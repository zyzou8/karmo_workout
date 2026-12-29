import React from 'react'
import { View } from 'react-native'
import * as ImageManipulator from 'expo-image-manipulator'
import { API_BASE_URL } from '../lib/api'
import { streamAnalysis, StreamError } from '../lib/streaming'
import { T, usePalette } from './ui'

/** The server's AI routes (Gemini on Vertex), as used by the Form tab and Body analysis. */

function file(uri: string, kind: 'photo' | 'video') {
  const ext = (uri.split('?')[0].split('.').pop() || '').toLowerCase()
  if (kind === 'video') {
    const type = ext === 'mp4' || ext === 'm4v' ? 'video/mp4' : 'video/quicktime'
    return { uri, name: `clip.${ext === 'mp4' || ext === 'm4v' ? 'mp4' : 'mov'}`, type }
  }
  const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'
  return { uri, name: `photo.${ext === 'png' ? 'png' : ext === 'webp' ? 'webp' : 'jpg'}`, type }
}

export function friendlyError(e: unknown): string {
  if (e instanceof StreamError) {
    if (e.kind === 'network') return 'No connection. Check your internet and try again.'
    if (e.kind === 'timeout') return 'That took too long. Try again.'
  }
  return 'The analysis could not finish. Try again in a moment.'
}

/** Strips the machine-readable tail lines (TARGET_DATA / NUTRIENT_DATA) from streamed text. */
export function splitData(text: string): { body: string; data: Record<string, number> | null } {
  const m = text.match(/\n?\s*[A-Z_]+_DATA:\s*(\{[^}]*\})\s*$/)
  if (!m) return { body: text.replace(/\n?\s*[A-Z_]+_DATA:.*$/s, ''), data: null }
  let data: Record<string, number> | null = null
  try { data = JSON.parse(m[1]) } catch { data = null }
  return { body: text.slice(0, m.index), data }
}

export function analyzePhoto(uri: string, exercise: string, locale: string, onText: (t: string) => void) {
  const form = new FormData()
  // @ts-expect-error React Native FormData file
  form.append('image', file(uri, 'photo'))
  form.append('exercise', exercise)
  form.append('locale', locale)
  return streamAnalysis('/api/analyze-motion', form, onText, 90000)
}

export type VideoResult = {
  formScore: number; summary: string; repCount: number; tempo: string
  strengths: string[]; safety: string[]; cues: string[]
  corrections: { issue: string; fix: string; bodyPart: string; timestampSec: number; severity: 'low' | 'medium' | 'high' }[]
}

export async function analyzeVideo(uri: string, exercise: string, locale: string, durationSec: number):
  Promise<{ ok: true; result: VideoResult } | { ok: false; error: string }> {
  const form = new FormData()
  // @ts-expect-error React Native FormData file
  form.append('video', file(uri, 'video'))
  form.append('exercise', exercise)
  form.append('locale', locale)
  form.append('durationSec', String(Math.max(1, Math.min(30, durationSec || 10))))
  try {
    const res = await fetch(`${API_BASE_URL}/api/analyze-motion-video`, { method: 'POST', body: form, credentials: 'include' })
    const json = await res.json().catch(() => ({}))
    if (res.ok && json.result) return { ok: true, result: json.result as VideoResult }
    const code = json.error as string | undefined
    const msg =
      code === 'unauthorized' ? 'Sign in again to analyze videos.'
      : code === 'quotaExceeded' ? 'You have used this week\'s video checks. Try a photo instead.'
      : code === 'tooLarge' ? 'That clip is too large. Keep it under 15 seconds.'
      : code === 'badType' ? 'That video format is not supported. Try recording in the app.'
      : 'The analysis could not finish. Try again in a moment.'
    return { ok: false, error: msg }
  } catch {
    return { ok: false, error: 'No connection. Check your internet and try again.' }
  }
}

export function analyzeMeal(input: { photo: string | null; description: string; mealType: string; goal: string; locale: string }, onText: (t: string) => void) {
  const form = new FormData()
  if (input.photo) {
    // @ts-expect-error React Native FormData file
    form.append('image', file(input.photo, 'photo'))
  }
  form.append('description', input.description)
  form.append('mealType', input.mealType)
  form.append('goal', input.goal)
  form.append('locale', input.locale)
  return streamAnalysis('/api/analyze-nutrition', form, onText, 90000)
}

/** A unique icon for a meal: the photo's thumbnail if there is one, else an SVG drawn by the AI. */
export async function makeMealIcon(photo: string | null, description: string, mealType: string): Promise<string | null> {
  if (photo) {
    try {
      const out = await ImageManipulator.manipulateAsync(photo, [{ resize: { width: 120, height: 120 } }],
        { compress: 0.55, format: ImageManipulator.SaveFormat.JPEG, base64: true })
      if (out.base64 && out.base64.length < 15000) return `data:image/jpeg;base64,${out.base64}`
    } catch { /* fall through to a drawn icon */ }
  }
  if (!description.trim()) return null
  try {
    const res = await fetch(`${API_BASE_URL}/api/meal-icon`, {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description, mealType }),
    })
    const json = await res.json().catch(() => ({}))
    return res.ok && typeof json.svg === 'string' ? json.svg : null
  } catch {
    return null
  }
}

export type BodyInput = {
  age: number; heightCm: number; weightKg: number; sex: string; fitness: string; goal: string
  days: number; equipment: string; bodyFat: number | null; muscleKg: number | null; locale: string; photo: string | null
}

export function analyzeBody(input: BodyInput, onText: (t: string) => void) {
  const form = new FormData()
  if (input.photo) {
    // @ts-expect-error React Native FormData file
    form.append('image', file(input.photo, 'photo'))
  }
  form.append('age', String(input.age))
  form.append('heightCm', String(Math.round(input.heightCm)))
  form.append('weightKg', String(Math.round(input.weightKg * 10) / 10))
  form.append('gender', input.sex)
  form.append('fitnessLevel', input.fitness)
  form.append('goals', input.goal)
  form.append('daysPerWeek', String(input.days))
  form.append('equipment', input.equipment)
  if (input.bodyFat != null) form.append('bodyFatPercent', String(input.bodyFat))
  if (input.muscleKg != null) form.append('skeletalMuscleKg', String(Math.round(input.muscleKg * 10) / 10))
  form.append('locale', input.locale)
  return streamAnalysis('/api/analyze-body', form, onText, 90000)
}

/** Light markdown: ## headings, - bullets, 1. lists, **bold** stripped to plain text. */
export function AiText({ text }: { text: string }) {
  const p = usePalette()
  const clean = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').replace(/`/g, '')
  const lines = text.split('\n')
  return (
    <View style={{ gap: 6 }}>
      {lines.map((raw, i) => {
        const line = raw.trimEnd()
        if (!line.trim()) return null
        if (/^\s*\|/.test(line)) {
          const cells = line.split('|').map(c => c.trim()).filter(Boolean)
          if (!cells.length || cells.every(c => /^:?-{2,}:?$/.test(c))) return null
          const head = i + 1 < lines.length && /^\s*\|\s*:?-{2,}/.test(lines[i + 1])
          return (
            <View key={i} style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: p.line, paddingVertical: 4 }}>
              {cells.map((c, j) => <T key={j} size="sm" tone={head ? 'muted' : j === 0 ? 'fg' : 'primary'} style={{ flex: 1, textAlign: j > 0 ? 'right' : 'left' }}>{clean(c)}</T>)}
            </View>
          )
        }
        const h = line.match(/^#{1,4}\s+(.*)$/)
        if (h) return <T key={i} size="lg" tone="primary" display style={{ marginTop: i ? 10 : 0 }}>{clean(h[1])}</T>
        const b = line.match(/^\s*[-*•]\s+(.*)$/)
        if (b) return (
          <View key={i} style={{ flexDirection: 'row', gap: 8, paddingLeft: 2 }}>
            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: p.leaf, marginTop: 8 }} />
            <T size="sm" leading="relaxed" style={{ flex: 1 }}>{clean(b[1])}</T>
          </View>
        )
        const n = line.match(/^\s*(\d+)[.)]\s+(.*)$/)
        if (n) return (
          <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
            <T size="sm" tone="leaf" style={{ width: 16 }}>{n[1]}.</T>
            <T size="sm" leading="relaxed" style={{ flex: 1 }}>{clean(n[2])}</T>
          </View>
        )
        return <T key={i} size="sm" leading="relaxed">{clean(line)}</T>
      })}
    </View>
  )
}
