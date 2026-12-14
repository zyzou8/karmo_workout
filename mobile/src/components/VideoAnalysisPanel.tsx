import React, { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { useVideoPlayer, VideoView } from 'expo-video'
import { useTheme } from '../lib/theme/ThemeContext'
import { useTranslation } from '../lib/i18n/LanguageContext'
import { API_BASE_URL } from '../lib/api'
import { loadWorkoutLog, saveWorkoutLog, WorkoutEntry } from '../lib/workoutLog'
import { fonts, radius, spacing } from '../theme'

/** Full-video form analysis (same server analysis as the web app), clips up to 15 seconds. */
export const VIDEO_MAX_SECONDS = 15
const VIDEO_MIN_SECONDS = 2

type Severity = 'low' | 'medium' | 'high'
interface VideoResult {
  formScore: number
  summary: string
  repCount: number
  tempo: string
  phases: { name: string; startSec: number; endSec: number; description: string }[]
  strengths: string[]
  corrections: { issue: string; fix: string; bodyPart: string; timestampSec: number; severity: Severity }[]
  jointAngles: { joint: string; timestampSec: number; observedDeg: number; targetMinDeg: number; targetMaxDeg: number; note: string }[]
  safety: string[]
  cues: string[]
}
interface Quota { used: number; limit: number; remaining: number; resetsAtISO: string }
interface Clip { uri: string; durationSec: number; mimeType: string; fileName: string }

const fmt = (s: number) => `${s.toFixed(1)}s`

export default function VideoAnalysisPanel({ exerciseEn, exerciseLabel }: { exerciseEn: string; exerciseLabel: string }) {
  const { colors } = useTheme()
  const { t, locale } = useTranslation()
  const styles = useMemo(() => createStyles(colors), [colors])

  const [clip, setClip] = useState<Clip | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<VideoResult | null>(null)
  const [quota, setQuota] = useState<Quota | null>(null)
  const [saved, setSaved] = useState(false)

  const player = useVideoPlayer(clip?.uri ?? null, p => { p.loop = false; p.muted = true })

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/analyze-motion-video`, { credentials: 'include' })
      .then(r => (r.ok ? r.json() : null))
      .then(q => { if (q) setQuota(q) })
      .catch(() => {})
  }, [])

  const accept = (asset: ImagePicker.ImagePickerAsset) => {
    const durationSec = (asset.duration ?? 0) / 1000
    setResult(null)
    setSaved(false)
    if (durationSec > VIDEO_MAX_SECONDS + 0.5) {
      setClip(null)
      setError(t('videoMobile.tooLong').replace('{seconds}', durationSec.toFixed(0)))
      return
    }
    if (durationSec > 0 && durationSec < VIDEO_MIN_SECONDS) {
      setClip(null)
      setError(t('videoAnalysis.errors.tooShort'))
      return
    }
    setError(null)
    const mimeType = asset.mimeType || (asset.uri.toLowerCase().endsWith('.mp4') ? 'video/mp4' : 'video/quicktime')
    setClip({ uri: asset.uri, durationSec, mimeType, fileName: asset.fileName || (mimeType === 'video/mp4' ? 'clip.mp4' : 'clip.mov') })
  }

  const record = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync()
    if (!perm.granted) { setError(t('videoAnalysis.errors.cameraDenied')); return }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['videos'],
      videoMaxDuration: VIDEO_MAX_SECONDS,
      // 640×480 keeps a 15 s clip to a few MB; plenty for pose cues.
      videoQuality: ImagePicker.UIImagePickerControllerQualityType.VGA640x480,
    })
    if (!res.canceled && res.assets[0]) accept(res.assets[0])
  }

  const upload = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      // iOS shows its trimmer and caps the clip at videoMaxDuration.
      allowsEditing: true,
      videoMaxDuration: VIDEO_MAX_SECONDS,
      videoExportPreset: ImagePicker.VideoExportPreset.H264_960x540,
    })
    if (!res.canceled && res.assets[0]) accept(res.assets[0])
  }

  const analyze = async () => {
    if (!clip) return
    setBusy(true)
    setError(null)
    setResult(null)
    setSaved(false)
    try {
      const form = new FormData()
      // @ts-expect-error React Native FormData accepts { uri, name, type } for files.
      form.append('video', { uri: clip.uri, name: clip.fileName, type: clip.mimeType })
      form.append('exercise', exerciseEn)
      form.append('locale', locale)
      form.append('durationSec', String(clip.durationSec || VIDEO_MAX_SECONDS))
      const res = await fetch(`${API_BASE_URL}/api/analyze-motion-video`, { method: 'POST', body: form, credentials: 'include' })
      const json = await res.json().catch(() => ({}))
      if (json.quota) setQuota(json.quota)
      if (!res.ok) {
        const code = typeof json.error === 'string' ? json.error : 'analysisFailed'
        setError(t(`videoAnalysis.errors.${code}`))
        return
      }
      const r = json.result as VideoResult
      setResult(r)
      if (r.formScore > 0) {
        const entry: WorkoutEntry = {
          id: Date.now().toString(),
          dateISO: new Date().toISOString(),
          exercise: exerciseLabel,
          source: 'motion',
          formScore: r.formScore,
          reps: r.repCount || undefined,
        }
        await saveWorkoutLog([entry, ...(await loadWorkoutLog())])
        setSaved(true)
      }
    } catch {
      setError(t('videoAnalysis.errors.network'))
    } finally {
      setBusy(false)
    }
  }

  const seek = (sec: number) => {
    try {
      player.currentTime = sec
      player.pause()
    } catch {}
  }

  const band = result && result.formScore > 0
    ? result.formScore >= 8 ? { label: t('honest.bandSolid'), fill: 1 }
      : result.formScore >= 5 ? { label: t('honest.bandMixed'), fill: 0.62 }
        : { label: t('honest.bandNeedsWork'), fill: 0.3 }
    : null

  const sevColor = (s: Severity) => (s === 'high' ? colors.red : s === 'medium' ? colors.amber : colors.olive)

  const List = ({ title, items, icon }: { title: string; items: string[]; icon: string }) =>
    items.length ? (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {items.map(i => <Text key={i} style={styles.bullet}>{icon} {i}</Text>)}
      </View>
    ) : null

  return (
    <View>
      <View style={styles.card}>
        <Text style={styles.title}>{t('videoMobile.title')}</Text>
        <Text style={styles.sub}>{t('videoMobile.subtitle')}</Text>

        {clip ? (
          <View>
            <VideoView player={player} style={styles.video} contentFit="contain" nativeControls />
            <Text style={styles.meta}>
              {clip.durationSec > 0 ? t('videoMobile.duration').replace('{seconds}', clip.durationSec.toFixed(1)) : ''}
            </Text>
          </View>
        ) : (
          <View style={styles.placeholder}>
            <Text style={{ fontSize: 34 }}>🎬</Text>
            <Text style={styles.meta}>{t('videoMobile.maxNote')}</Text>
          </View>
        )}

        <View style={styles.row}>
          <TouchableOpacity style={styles.secondaryBtn} onPress={record} disabled={busy}>
            <Text style={styles.secondaryText}>● {t('videoMobile.record')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={upload} disabled={busy}>
            <Text style={styles.secondaryText}>📁 {t('videoMobile.upload')}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={[styles.primaryBtn, (!clip || busy) && { opacity: 0.45 }]} onPress={analyze} disabled={!clip || busy}>
          {busy ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>{t('videoMobile.analyze')}</Text>}
        </TouchableOpacity>
        {busy && <Text style={styles.meta}>{t('videoAnalysis.analyzingLong')}</Text>}

        {quota && (
          <Text style={styles.meta}>
            {t('videoAnalysis.quotaLabel')}: {t('videoAnalysis.quotaLeft').replace('{remaining}', String(quota.remaining)).replace('{limit}', String(quota.limit))}
          </Text>
        )}
        {error && <Text style={styles.error}>{error}</Text>}
      </View>

      {!clip && !result && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t('motion.tipsTitle')}</Text>
          {[t('videoAnalysis.tip1'), t('videoAnalysis.tip2'), t('videoAnalysis.tip3'), t('videoMobile.maxNote')].map(tip => (
            <Text key={tip} style={styles.bullet}>• {tip}</Text>
          ))}
        </View>
      )}

      {result && (
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>{t('motion.resultsTitle')}</Text>
            <View style={styles.aiChip}><Text style={styles.aiChipText}>{t('honest.aiCue')}</Text></View>
          </View>

          {band && (
            <View style={styles.band}>
              <Text style={styles.bandLabel}>{t('honest.bandLabel')}</Text>
              <Text style={styles.bandValue}>{band.label}</Text>
              <View style={styles.track}><View style={[styles.fill, { width: `${Math.round(band.fill * 100)}%` }]} /></View>
              <Text style={styles.meta}>{t('honest.bandHint')}</Text>
            </View>
          )}

          <Text style={styles.body}>{result.summary}</Text>
          <View style={styles.chips}>
            {result.repCount > 0 && <Text style={styles.chip}>🔁 {result.repCount} {t('videoAnalysis.reps')}</Text>}
            {!!result.tempo && <Text style={styles.chip}>⏱ {result.tempo}</Text>}
          </View>

          {result.phases.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('videoAnalysis.phasesTitle')}</Text>
              {result.phases.map((p, i) => (
                <TouchableOpacity key={i} onPress={() => seek(p.startSec)} style={styles.item}>
                  <Text style={styles.itemTitle}>{p.name} <Text style={styles.time}>{fmt(p.startSec)}–{fmt(p.endSec)}</Text></Text>
                  <Text style={styles.itemBody}>{p.description}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {result.corrections.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('videoAnalysis.correctionsTitle')}</Text>
              {result.corrections.map((c, i) => (
                <TouchableOpacity key={i} onPress={() => seek(c.timestampSec)} style={[styles.item, { borderLeftColor: sevColor(c.severity) }]}
                  accessibilityHint={t('videoMobile.jumpTo').replace('{time}', fmt(c.timestampSec))}>
                  <Text style={styles.itemTitle}>
                    {c.issue} <Text style={[styles.time, { color: sevColor(c.severity) }]}>{t(`videoAnalysis.severity.${c.severity}`)} · {fmt(c.timestampSec)}</Text>
                  </Text>
                  <Text style={styles.itemBody}>→ {c.fix}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {result.jointAngles.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('videoAnalysis.anglesTitle')}</Text>
              {result.jointAngles.map((a, i) => {
                const ok = a.observedDeg >= a.targetMinDeg && a.observedDeg <= a.targetMaxDeg
                return (
                  <TouchableOpacity key={i} onPress={() => seek(a.timestampSec)} style={styles.item}>
                    <Text style={styles.itemTitle}>{a.joint} <Text style={styles.time}>{fmt(a.timestampSec)}</Text></Text>
                    <Text style={styles.itemBody}>
                      {t('videoAnalysis.yours')} ~{Math.round(a.observedDeg)}° · {t('videoAnalysis.target')} {Math.round(a.targetMinDeg)}–{Math.round(a.targetMaxDeg)}° ·{' '}
                      <Text style={{ color: ok ? colors.olive : colors.amber }}>{ok ? t('videoAnalysis.inRange') : t('videoAnalysis.outOfRange')}</Text>
                    </Text>
                    {!!a.note && <Text style={styles.itemBody}>{a.note}</Text>}
                  </TouchableOpacity>
                )
              })}
            </View>
          )}

          <List title={t('videoAnalysis.strengthsTitle')} items={result.strengths} icon="✓" />
          <List title={t('videoAnalysis.cuesTitle')} items={result.cues} icon="💬" />
          <List title={t('videoAnalysis.safetyTitle')} items={result.safety} icon="⚠︎" />

          {saved && <Text style={styles.meta}>{t('videoMobile.savedToLog')}</Text>}
          <View style={styles.row}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={analyze} disabled={busy}>
              <Text style={styles.secondaryText}>↻ {t('honest.reanalyze')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn}
              onPress={() => Share.share({
                message: `${t('motion.resultsTitle')} — ${exerciseLabel} (${t('honest.aiCue')})\n${band ? `${band.label}\n` : ''}\n${result.summary}\n\n${result.cues.map(c => `• ${c}`).join('\n')}`,
              }).catch(() => {})}>
              <Text style={styles.secondaryText}>↗ {t('honest.share')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  )
}

function createStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    card: { backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginTop: spacing.lg },
    title: { fontFamily: fonts.heading, fontSize: 20, color: colors.textPrimary },
    sub: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textMuted, marginTop: 4, marginBottom: spacing.md },
    video: { width: '100%', height: 260, borderRadius: radius.lg, backgroundColor: '#000' },
    placeholder: { height: 150, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderLight, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
    meta: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted, marginTop: spacing.sm, textAlign: 'center' },
    row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
    secondaryBtn: { flex: 1, paddingVertical: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.cardAlt, alignItems: 'center' },
    secondaryText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.textPrimary },
    primaryBtn: { marginTop: spacing.md, paddingVertical: 14, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center' },
    primaryText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.onPrimary },
    error: { marginTop: spacing.md, fontFamily: fonts.bodyBold, fontSize: 14, color: colors.red, textAlign: 'center' },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
    aiChip: { backgroundColor: colors.sageSoft, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4 },
    aiChipText: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.olive },
    band: { backgroundColor: colors.cardAlt, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.md },
    bandLabel: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
    bandValue: { fontFamily: fonts.heading, fontSize: 22, color: colors.textPrimary, marginVertical: 4 },
    track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
    fill: { height: 8, borderRadius: 4, backgroundColor: colors.olive },
    body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary, marginTop: spacing.md },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
    chip: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textSecondary, backgroundColor: colors.cardAlt, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4, overflow: 'hidden' },
    section: { marginTop: spacing.lg },
    sectionTitle: { fontFamily: fonts.heading, fontSize: 17, color: colors.textPrimary, marginBottom: spacing.sm },
    item: { borderLeftWidth: 3, borderLeftColor: colors.sage, paddingLeft: spacing.md, paddingVertical: 6, marginBottom: spacing.sm },
    itemTitle: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.textPrimary },
    itemBody: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textSecondary, marginTop: 2 },
    time: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted },
    bullet: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginBottom: 4 },
  })
}
