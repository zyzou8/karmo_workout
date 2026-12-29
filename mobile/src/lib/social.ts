import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { API_BASE_URL } from './api'
import { loadWorkoutLog, WorkoutEntry } from './workoutLog'
import { loadNutritionLog } from './nutrition'
import { loadUnits, kgToDisplay, WeightUnit } from './units'

/** Client for /api/social: friends by code, feed, 7-day ranking, block and report. */

export type PostKind = 'workout' | 'achievement' | 'meal'
export interface SocialFriend { id: string; code: string; displayName: string }
export interface SocialPost { id: string; personId: string; displayName: string; kind: PostKind; summary: string; createdAt: string; mine: boolean; icon?: string }
export interface SocialRank { personId: string; displayName: string; calories: number; protein: number; workouts: number; you: boolean }
export interface SocialFeed {
  me: { id: string; code: string; displayName: string; since: string }
  friends: SocialFriend[]
  requests: SocialFriend[]
  sent: SocialFriend[]
  blocked: SocialFriend[]
  posts: SocialPost[]
  rank: SocialRank[]
  status?: 'pending' | 'accepted'
}

export type SocialAction =
  | { action: 'profile'; displayName: string }
  | { action: 'add'; code: string }
  | { action: 'accept' | 'decline' | 'remove' | 'block' | 'unblock'; personId: string }
  | { action: 'deletePost'; postId: string }
  | { action: 'report'; personId: string; postId?: string; reason: string }

/** Synced with the account, so the choice follows you to the web and other phones. */
const SHARE_KEY = 'karmo_social_share'

export async function loadSharing(): Promise<boolean> {
  return (await AsyncStorage.getItem(SHARE_KEY).catch(() => null)) !== '0'
}
export async function saveSharing(on: boolean): Promise<void> {
  await AsyncStorage.setItem(SHARE_KEY, on ? '1' : '0').catch(() => {})
}

export class SocialRequestError extends Error {
  detail: string
  constructor(code: string, detail = '') { super(code); this.detail = detail }
}

async function call(init?: { body: object }): Promise<SocialFeed> {
  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}/api/social`, init
      ? { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(init.body) }
      : { credentials: 'include', headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    throw new SocialRequestError('network', `${init ? 'POST' : 'GET'} ${API_BASE_URL}/api/social · ${(e as Error)?.message ?? e}`)
  }
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new SocialRequestError(json.error || 'server', `HTTP ${res.status}`)
  return json as SocialFeed
}

export const fetchSocial = () => call()
export const socialAction = (body: SocialAction) => call({ body })

/* ---- publishing workouts, records and meals ---- */

function setsLine(e: WorkoutEntry, unit: WeightUnit): string {
  const w = (kg: number) => `${kgToDisplay(kg, unit)} ${unit}`
  if (e.setDetails?.length) {
    const top = Math.max(...e.setDetails.map(s => s.weightKg))
    const reps = e.setDetails.map(s => s.reps)
    const same = reps.every(r => r === reps[0])
    const shape = same ? `${e.setDetails.length}×${reps[0]}` : `${e.setDetails.length} sets`
    return top > 0 ? `${shape} @ ${w(top)}` : shape
  }
  if (e.sets && e.reps) return e.weightKg ? `${e.sets}×${e.reps} @ ${w(e.weightKg)}` : `${e.sets}×${e.reps}`
  if (e.durationMin) return `${e.durationMin} min`
  if (e.formScore != null) return `Form ${e.formScore}/10`
  return ''
}

const topKg = (e: WorkoutEntry) => (e.setDetails?.length ? Math.max(...e.setDetails.map(s => s.weightKg)) : e.weightKg || 0)
const safeId = (id: string) => id.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60)

/** Feed items for everything logged since you joined Social. The server ignores repeats. */
async function buildItems(since: string) {
  const [workouts, meals, units] = await Promise.all([loadWorkoutLog(), loadNutritionLog(), loadUnits()])
  const items: { sourceId: string; kind: PostKind; summary: string; calories?: number; protein?: number; at: string }[] = []
  const oldestFirst = [...workouts].sort((a, b) => a.dateISO.localeCompare(b.dateISO))
  for (const e of oldestFirst) {
    const id = safeId(e.id)
    if (e.dateISO < since || id.length < 4) continue
    const line = setsLine(e, units.weight)
    items.push({ sourceId: `workout:${id}`, kind: 'workout', summary: line ? `${e.exercise} · ${line}` : e.exercise, at: e.dateISO })
    const top = topKg(e)
    const name = e.exercise.trim().toLowerCase()
    const prior = oldestFirst.filter(p => p.dateISO < e.dateISO && p.exercise.trim().toLowerCase() === name)
    if (top > 0 && prior.length && top > Math.max(...prior.map(topKg))) {
      items.push({ sourceId: `record:${id}`, kind: 'achievement', summary: `${e.exercise} · ${kgToDisplay(top, units.weight)} ${units.weight}`, at: e.dateISO })
    }
  }
  for (const m of meals) {
    const id = safeId(m.id)
    if (m.dateISO < since || id.length < 4) continue
    const kcal = Math.round(m.nutrients?.calories ?? 0)
    items.push({
      sourceId: `meal:${id}`,
      kind: 'meal',
      summary: `${m.mealType} · ${m.title || 'Meal'}${kcal ? ` · ${kcal} kcal` : ''}`,
      calories: kcal,
      protein: Math.round(m.nutrients?.protein ?? 0),
      at: m.timestamp || m.dateISO,
    })
  }
  return items
}

/** Post new logs (when sharing is on). Batches of 50, the server's limit per call. */
export async function publishLogs(since: string): Promise<void> {
  if (!(await loadSharing())) return
  const items = await buildItems(since)
  for (let i = 0; i < items.length; i += 50) {
    await call({ body: { action: 'publish', items: items.slice(i, i + 50) } as unknown as SocialAction })
  }
}

/* ---- hook ---- */

/** Feed state with refresh every 15 s while the app is open, plus one-shot actions. */
export function useSocialFeed(active: boolean) {
  const [feed, setFeed] = useState<SocialFeed | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const published = useRef(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      let next = await fetchSocial()
      if (!published.current) {
        published.current = true
        await publishLogs(next.me.since).catch(() => { published.current = false })
        next = await fetchSocial()
      }
      setFeed(next)
      setError(null)
    } catch (e) {
      setError(e instanceof SocialRequestError ? e.message : 'server')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!active) return
    published.current = false
    void load()
    const timer = setInterval(() => { if (AppState.currentState === 'active') void load() }, 15000)
    return () => clearInterval(timer)
  }, [active, load])

  /** Run an action; returns an error code or null. The feed updates from the response. */
  const act = useCallback(async (body: SocialAction): Promise<{ error: string | null; status?: string }> => {
    try {
      const next = await socialAction(body)
      setFeed(next)
      return { error: null, status: next.status }
    } catch (e) {
      return { error: e instanceof SocialRequestError ? e.message : 'server' }
    }
  }, [])

  return { feed, error, loading, reload: load, act }
}
