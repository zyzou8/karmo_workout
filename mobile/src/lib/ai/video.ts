import AsyncStorage from '@react-native-async-storage/async-storage'
import { AiError, fileToBase64, generate } from './gemini'
import { VIDEO_SCHEMA, videoSystem } from './prompts'

export type Severity = 'low' | 'medium' | 'high'
export interface VideoResult {
  formScore: number
  summary: string
  repCount: number
  tempo: string
  phases: { name: string; startSec: number; endSec: number; description: string }[]
  strengths: string[]
  corrections: { issue: string; fix: string; bodyPart: string; timestampSec: number; severity: Severity; focusX: number; focusY: number }[]
  jointAngles: { joint: string; timestampSec: number; observedDeg: number; targetMinDeg: number; targetMaxDeg: number; note: string }[]
  safety: string[]
  cues: string[]
}
export interface Quota { used: number; limit: number; remaining: number; resetsAtISO: string }

/** Same weekly allowance as the web app; kept on the phone (and in iCloud). */
export const WEEKLY_VIDEO_LIMIT = 7
const USAGE_KEY = 'karmo_video_usage'
/** Inline requests to Gemini are capped at 20 MB; base64 adds a third. */
export const VIDEO_MAX_BYTES = 14 * 1024 * 1024

function weekStart(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)) // Monday
  return d
}

async function readUsage(): Promise<{ weekStartISO: string; used: number }> {
  const start = weekStart().toISOString()
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(USAGE_KEY)) || 'null')
    if (saved && saved.weekStartISO === start) return { weekStartISO: start, used: Number(saved.used) || 0 }
  } catch {}
  return { weekStartISO: start, used: 0 }
}

const toQuota = (used: number): Quota => {
  const reset = weekStart()
  reset.setDate(reset.getDate() + 7)
  return { used, limit: WEEKLY_VIDEO_LIMIT, remaining: Math.max(0, WEEKLY_VIDEO_LIMIT - used), resetsAtISO: reset.toISOString() }
}

export async function getVideoQuota(): Promise<Quota> {
  return toQuota((await readUsage()).used)
}

async function addUsage(delta: number) {
  const u = await readUsage()
  const used = Math.max(0, u.used + delta)
  await AsyncStorage.setItem(USAGE_KEY, JSON.stringify({ weekStartISO: u.weekStartISO, used }))
  return toQuota(used)
}

const clamp = (v: unknown, lo: number, hi: number, fallback = lo) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback
}
const strings = (v: unknown) => (Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 6) : [])

/** Keep the model's output inside the shapes and ranges the screen expects. */
function sanitize(raw: Record<string, unknown>, durationSec: number): VideoResult {
  const end = durationSec > 0 ? durationSec : 15
  const arr = (v: unknown) => (Array.isArray(v) ? (v as Record<string, unknown>[]) : [])
  return {
    formScore: Math.round(clamp(raw.formScore, 0, 10)),
    summary: String(raw.summary ?? ''),
    repCount: Math.round(clamp(raw.repCount, 0, 100)),
    tempo: String(raw.tempo ?? ''),
    phases: arr(raw.phases).slice(0, 6).map(p => {
      const startSec = clamp(p.startSec, 0, end)
      return { name: String(p.name ?? ''), startSec, endSec: clamp(p.endSec, startSec, end, end), description: String(p.description ?? '') }
    }),
    strengths: strings(raw.strengths),
    corrections: arr(raw.corrections).slice(0, 4).map(c => ({
      issue: String(c.issue ?? ''), fix: String(c.fix ?? ''), bodyPart: String(c.bodyPart ?? ''),
      timestampSec: clamp(c.timestampSec, 0, end),
      severity: (['low', 'medium', 'high'].includes(String(c.severity)) ? c.severity : 'medium') as Severity,
      focusX: clamp(c.focusX, 0, 1, 0.5), focusY: clamp(c.focusY, 0, 1, 0.5),
    })),
    jointAngles: arr(raw.jointAngles).slice(0, 3).map(a => {
      const targetMinDeg = clamp(a.targetMinDeg, 0, 180)
      return {
        joint: String(a.joint ?? ''), timestampSec: clamp(a.timestampSec, 0, end),
        observedDeg: clamp(a.observedDeg, 0, 180), targetMinDeg,
        targetMaxDeg: clamp(a.targetMaxDeg, targetMinDeg, 180, targetMinDeg), note: String(a.note ?? ''),
      }
    }),
    safety: strings(raw.safety),
    cues: strings(raw.cues),
  }
}

export type VideoOutcome =
  | { ok: true; result: VideoResult; quota: Quota }
  | { ok: false; error: 'quotaExceeded' | 'tooLarge' | 'network' | 'analysisFailed'; quota: Quota }

/** Analyze a whole clip (up to 15 s) with Gemini. Uses one of this week's analyses only if it succeeds. */
export async function analyzeVideo(o: { uri: string; mimeType: string; exercise: string; locale: string; durationSec: number }): Promise<VideoOutcome> {
  const before = await getVideoQuota()
  if (before.remaining <= 0) return { ok: false, error: 'quotaExceeded', quota: before }

  let data: string
  try {
    data = await fileToBase64(o.uri)
  } catch {
    return { ok: false, error: 'analysisFailed', quota: before }
  }
  if ((data.length * 3) / 4 > VIDEO_MAX_BYTES) return { ok: false, error: 'tooLarge', quota: before }

  const durationSec = clamp(o.durationSec, 0, 30, 15)
  const mimeType = o.mimeType === 'video/x-m4v' ? 'video/mp4' : o.mimeType
  try {
    const text = await generate({
      system: videoSystem(o.locale),
      contents: [{
        role: 'user',
        parts: [
          { inlineData: { data, mimeType } },
          { text: `Exercise: ${o.exercise.slice(0, 80)}. The clip is about ${durationSec.toFixed(1)} seconds long. Analyze my form over the whole clip.` },
        ],
      }],
      maxOutputTokens: 4096,
      temperature: 0.4,
      responseJsonSchema: VIDEO_SCHEMA,
    })
    const result = sanitize(JSON.parse(text), durationSec)
    return { ok: true, result, quota: await addUsage(1) }
  } catch (e) {
    console.warn('karmo: video analysis failed', e)
    const network = e instanceof AiError && (e.kind === 'network' || e.kind === 'timeout')
    return { ok: false, error: network ? 'network' : 'analysisFailed', quota: before }
  }
}
