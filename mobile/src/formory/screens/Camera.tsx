import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Image, ScrollView, Share, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { useVideoPlayer, VideoView } from 'expo-video'
import { Camera as CameraIcon, ChevronLeft, RefreshCw, Share2 } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BODY_PARTS, EXERCISE_CATALOG, useFormory, type BodyPart } from '../formory-store'
import { uiCopy } from '../ui-copy'
import { cueFor, frameHint, partOf } from '../helpers'
import { AiText, analyzePhoto, analyzeVideo, friendlyError, type VideoResult } from '../ai'
import { ExerciseArt, Grid, H1, Kicker, Layer, Press, Row, T, alpha, usePalette } from '../ui'

export type Shot = { url: string; kind: 'photo' | 'video'; seconds?: number }

function Media({ shot }: { shot: Shot }) {
  const player = useVideoPlayer(shot.kind === 'video' ? shot.url : null, pl => { pl.loop = false })
  return shot.kind === 'video'
    ? <VideoView player={player} style={{ width: '100%', height: '100%' }} contentFit="contain" nativeControls />
    : <Image source={{ uri: shot.url }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
}

/** Form tab (prototype `CameraScreen`): pick → capture → review → analyze. */
export function CameraScreen({ initialExercise, shootAgain, onDone }: { initialExercise: string | null; shootAgain: number; onDone: (shot: Shot) => void }) {
  const p = usePalette()
  const insets = useSafeAreaInsets()
  const sessions = useFormory(s => s.sessions)
  const setLastCue = useFormory(s => s.setLastCue)
  const ui = uiCopy(useFormory(s => s.locale))
  const f = ui.form
  const log = ui.log
  const [part, setPart] = useState<BodyPart | null>(initialExercise ? partOf(initialExercise) : null)
  const [exercise, setExercise] = useState<string | null>(initialExercise)
  const [step, setStep] = useState<'pick' | 'capture' | 'review'>(initialExercise ? 'capture' : 'pick')
  const [mode, setMode] = useState<'photo' | 'video'>('photo')
  const [media, setMedia] = useState<Shot | null>(null)
  const seenAgain = useRef(shootAgain)
  const cam = useRef<CameraView>(null)
  const [perm, requestPerm] = useCameraPermissions()
  const [facing, setFacing] = useState<'back' | 'front'>('back')
  const [ready, setReady] = useState(false)
  const [recording, setRecording] = useState(false)
  const [secs, setSecs] = useState(0)
  const recent = sessions.find(session => partOf(session.exercise))?.exercise ?? null

  useEffect(() => {
    if (seenAgain.current === shootAgain) return
    seenAgain.current = shootAgain
    setMedia(null)
    setStep('capture')
  }, [shootAgain])

  function choose(name: string) {
    setExercise(name)
    setPart(partOf(name))
    setStep('capture')
  }

  useEffect(() => {
    if (!initialExercise) return
    choose(initialExercise)
    // Jump to this exercise only when Home asks for a form check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialExercise])

  function take(res: ImagePicker.ImagePickerResult) {
    const asset = !res.canceled ? res.assets?.[0] : undefined
    if (!asset) return
    setMedia({ url: asset.uri, kind: asset.type === 'video' ? 'video' : 'photo', seconds: asset.duration ? asset.duration / 1000 : undefined })
    setStep('review')
  }

  useEffect(() => {
    if (!recording) return
    setSecs(0)
    const t = setInterval(() => setSecs(n => n + 1), 1000)
    return () => clearInterval(t)
  }, [recording])

  // The live view unmounts outside the capture step; wait for it to be ready again.
  useEffect(() => { if (step !== 'capture') { setReady(false); setRecording(false) } }, [step])

  /** Fallback when the in-frame camera isn't available: the system camera. */
  async function systemCapture() {
    const ok = await ImagePicker.requestCameraPermissionsAsync()
    if (!ok.granted) { Alert.alert('Camera access is off', 'Turn it on in Settings to film your form.'); return }
    take(await ImagePicker.launchCameraAsync({ mediaTypes: [mode === 'photo' ? 'images' : 'videos'], videoMaxDuration: 15, quality: 0.8 }))
  }

  async function openCapture() {
    if (!perm?.granted) {
      const res = await requestPerm()
      if (!res.granted) { if (!res.canAskAgain) Alert.alert('Camera access is off', 'Turn it on in Settings to film your form.'); return }
      return // the live view appears now; the next tap shoots
    }
    if (!cam.current || !ready) return void systemCapture()
    try {
      if (mode === 'photo') {
        const pic = await cam.current.takePictureAsync({ quality: 0.8 })
        if (pic?.uri) { setMedia({ url: pic.uri, kind: 'photo' }); setStep('review') }
        return
      }
      if (recording) { cam.current.stopRecording(); return }
      setRecording(true)
      const started = Date.now()
      const clip = await cam.current.recordAsync({ maxDuration: 15 })
      setRecording(false)
      if (clip?.uri) { setMedia({ url: clip.uri, kind: 'video', seconds: (Date.now() - started) / 1000 }); setStep('review') }
    } catch {
      setRecording(false)
      void systemCapture()
    }
  }
  async function openUpload() {
    take(await ImagePicker.launchImageLibraryAsync({ mediaTypes: [mode === 'photo' ? 'images' : 'videos'], quality: 0.8 }))
  }
  function retake() { setMedia(null); setStep('capture') }
  function analyze() {
    if (!exercise || !media) return
    const cues = cueFor(exercise)
    setLastCue({ exercise, cues: [...cues] })
    onDone(media)
  }

  if (step === 'pick' || !exercise) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: p.bg }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24 + insets.top, paddingBottom: 16 }}>
        <Kicker>{f.kicker}</Kicker>
        {!part ? (
          <>
            <H1>{f.which}</H1>
            <T tone="muted" style={{ marginTop: 8 }}>{f.whichHint}</T>
            {recent && (
              <Press onPress={() => choose(recent)} style={{ marginTop: 20, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, backgroundColor: p.surface, padding: 12 }}>
                <ExerciseArt name={recent} />
                <View>
                  <T size="xs" kicker>{f.recent}</T>
                  <T size="lg" tone="primary">{recent}</T>
                </View>
              </Press>
            )}
            <Grid cols={2} gap={2} style={{ marginTop: 20 }}>
              {BODY_PARTS.map(name => (
                <Press key={name} onPress={() => setPart(name)} style={{ height: 64, borderRadius: 16, backgroundColor: p.surface, paddingHorizontal: 16, justifyContent: 'center' }}>
                  <T size="lg" tone="primary">{log.part[name]}</T>
                </Press>
              ))}
            </Grid>
          </>
        ) : (
          <>
            <Press onPress={() => setPart(null)} style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <ChevronLeft size={16} color={p.muted} />
              <T size="sm" tone="muted">{f.parts}</T>
            </Press>
            <H1>{log.part[part]}</H1>
            <T tone="muted" style={{ marginTop: 8 }}>{f.frame}</T>
            <View style={{ marginTop: 20, gap: 8 }}>
              {EXERCISE_CATALOG[part].map(name => (
                <Press key={name} onPress={() => choose(name)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, backgroundColor: p.surface, padding: 12 }}>
                  <ExerciseArt name={name} />
                  <T size="lg" tone="primary">{name}</T>
                </Press>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    )
  }

  if (step === 'review' && media) {
    return (
      <View style={{ flex: 1, backgroundColor: p.bg, paddingHorizontal: 20, paddingTop: 16 + insets.top, paddingBottom: 16 }}>
        <Kicker>{f.check}</Kicker>
        <H1 size="3xl">{exercise}</H1>
        <T size="sm" tone="muted" style={{ marginTop: 4 }}>{media.kind === 'video' ? f.clip : f.photoStays}</T>
        <View style={{ marginTop: 16, flex: 1, minHeight: 0, overflow: 'hidden', borderRadius: 24, backgroundColor: p.surface }}>
          <Media shot={media} />
        </View>
        <Grid cols={2} gap={3} style={{ marginTop: 16 }}>
          <Press onPress={retake} style={{ height: 56, borderRadius: 16, borderWidth: 1, borderColor: p.line, alignItems: 'center', justifyContent: 'center' }}><T>{f.retake}</T></Press>
          <Press onPress={analyze} style={{ height: 56, borderRadius: 16, backgroundColor: p.primary, alignItems: 'center', justifyContent: 'center' }}><T tone="primaryFg">{f.analyze}</T></Press>
        </Grid>
      </View>
    )
  }

  // Capture: dark olive screen with the framing guide (bg-primary text-primary-fg).
  const corner = { position: 'absolute' as const, width: 32, height: 32, borderColor: p.sage }
  return (
    <View style={{ flex: 1, backgroundColor: p.primary, paddingTop: insets.top }}>
      <Row gap={3} style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <ExerciseArt name={exercise} size={48} radius={12} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T size="lg" tone="primaryFg" lines={1}>{exercise}</T>
          <T size="xs" tone="sage">{part ? log.part[part] : f.kicker}</T>
        </View>
        <Press onPress={() => { setPart(partOf(exercise)); setStep('pick') }} style={{ height: 40, paddingHorizontal: 8, justifyContent: 'center' }}>
          <T size="sm" tone="sage">{f.change}</T>
        </Press>
      </Row>
      <View style={{ marginHorizontal: 16, marginTop: 12, minHeight: 192, flex: 1, overflow: 'hidden', borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.3)' }}>
        {perm?.granted ? (
          <CameraView ref={cam} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} facing={facing}
            mode={mode === 'photo' ? 'picture' : 'video'} mute videoQuality="720p" onCameraReady={() => setReady(true)} />
        ) : (
          <Press onPress={() => void requestPerm()} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <CameraIcon size={28} color={p.sage} />
            <T size="sm" tone="sage">Tap to turn on the camera</T>
          </Press>
        )}
        <View pointerEvents="none" style={{ position: 'absolute', top: 24, left: 24, right: 24, bottom: 24 }}>
          <View style={[corner, { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2 }]} />
          <View style={[corner, { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2 }]} />
          <View style={[corner, { bottom: 48, left: 0, borderBottomWidth: 2, borderLeftWidth: 2 }]} />
          <View style={[corner, { bottom: 48, right: 0, borderBottomWidth: 2, borderRightWidth: 2 }]} />
        </View>
        <T size="sm" tone="sage" style={{ position: 'absolute', left: 16, right: 64, bottom: 16 }}>{frameHint(exercise, f)}</T>
        {perm?.granted && !recording && (
          <Press label="Flip camera" onPress={() => { setReady(false); setFacing(v => (v === 'back' ? 'front' : 'back')) }}
            style={{ position: 'absolute', right: 12, bottom: 8, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' }}>
            <RefreshCw size={18} color={p.primaryFg} />
          </Press>
        )}
      </View>
      <View style={{ alignItems: 'center', paddingTop: 16 }}>
        <View style={{ flexDirection: 'row', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', padding: 4 }}>
          {(['photo', 'video'] as const).map(item => (
            <Press key={item} onPress={() => { if (!recording) setMode(item) }} style={{ height: 40, borderRadius: 999, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: mode === item ? p.sage : 'transparent' }}>
              <T size="sm" tone={mode === item ? 'primary' : 'primaryFg'}>{item === 'photo' ? f.photo : f.video}</T>
            </Press>
          ))}
        </View>
      </View>
      <Row style={{ justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16 }}>
        <Press onPress={() => void openUpload()} style={{ height: 48, width: 64, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <CameraIcon size={16} color={p.primaryFg} />
          <T size="sm" tone="primaryFg">{f.upload}</T>
        </Press>
        <Press onPress={() => void openCapture()} label={recording ? 'Stop recording' : mode === 'photo' ? 'Capture photo' : 'Capture video'}
          style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
          {recording
            ? <View style={{ alignItems: 'center', gap: 4 }}><View style={{ width: 22, height: 22, borderRadius: 5, backgroundColor: p.primary }} /><T size="xs" tone="primary">{`0:${String(secs).padStart(2, '0')}`}</T></View>
            : <T size="sm" tone="primary">{mode === 'photo' ? f.photo : f.video}</T>}
        </Press>
        <T size="xs" tone="sage" style={{ width: 64, textAlign: 'right' }}>{mode === 'photo' ? f.still : f.about}</T>
      </Row>
    </View>
  )
}

/** Result layer (prototype `Results`), with the real AI analysis under the shot. */
export function Results({ shot, onClose, onAgain }: { shot: Shot | null; onClose: () => void; onAgain: () => void }) {
  const p = usePalette()
  const insets = useSafeAreaInsets()
  const cue = useFormory(s => s.lastCue)
  const setLastCue = useFormory(s => s.setLastCue)
  const locale = useFormory(s => s.locale)
  const f = uiCopy(locale).form
  const [shared, setShared] = useState(false)
  const [text, setText] = useState('')
  const [video, setVideo] = useState<VideoResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const exercise = cue?.exercise ?? 'exercise'
  const aiCue = video?.cues?.[0] ?? text.match(/Coaching Cues[^\n]*\n+(?:\s*(?:\d+[.)]|[-*•])\s+)(.+)/)?.[1]?.replace(/\*\*/g, '').replace(/^"|"$/g, '')
  const line = aiCue ?? cue?.cues[0] ?? 'Keep the working joints in frame.'

  useEffect(() => {
    if (!shot) return
    let live = true
    setBusy(true); setError(null); setText(''); setVideo(null)
    const done = () => { if (live) setBusy(false) }
    if (shot.kind === 'video') {
      void analyzeVideo(shot.url, exercise, locale, shot.seconds ?? 10).then(res => {
        if (!live) return
        if (res.ok) { setVideo(res.result); if (res.result.cues?.length) setLastCue({ exercise, cues: res.result.cues }) }
        else setError(res.error)
      }).finally(done)
    } else {
      analyzePhoto(shot.url, exercise, locale, t => { if (live) setText(t) })
        .catch(e => { if (live) setError(friendlyError(e)) })
        .finally(done)
    }
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shot?.url, attempt])

  async function share() {
    const body = video ? `${exercise}: ${video.summary}\n${video.cues.map(c => `• ${c}`).join('\n')}` : `${exercise}: ${line}`
    try {
      const res = await Share.share({ title: 'SolidRep form check', message: body })
      setShared(res.action === Share.sharedAction)
    } catch {
      setShared(false)
    }
  }

  const card = { marginTop: 12, borderRadius: 16, backgroundColor: p.surface, padding: 16 }
  const sev = { high: '#b4533c', medium: '#b98a2e', low: p.leaf } as const

  return (
    <Layer>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24 + insets.top, paddingBottom: 24 + insets.bottom }}>
        <Press onPress={onClose} style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
          <ChevronLeft size={20} color={p.muted} />
          <T size="sm" tone="muted">{f.back}</T>
        </Press>
        <T size="sm" tone="muted" style={{ marginTop: 12 }}>{cue?.exercise ?? f.kicker}</T>
        <View style={{ marginTop: 12, height: 420, overflow: 'hidden', borderRadius: 24, backgroundColor: p.surface }}>
          {shot ? <Media shot={shot} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><T size="sm" tone="muted">{f.noPhoto}</T></View>}
          <View style={{ position: 'absolute', left: 12, right: 12, bottom: 12, borderRadius: 16, backgroundColor: alpha(p.primary, 0.9), paddingHorizontal: 12, paddingVertical: 8 }}>
            <T size="sm" tone="primaryFg">{line}</T>
          </View>
        </View>

        {busy && !text && (
          <View style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            <ActivityIndicator color={p.leaf} />
            <T size="sm" tone="muted" style={{ flex: 1 }}>{shot?.kind === 'video' ? 'Watching your clip. This takes about 20 seconds.' : 'Checking your form…'}</T>
          </View>
        )}
        {error && (
          <View style={card}>
            <T size="sm">{error}</T>
            <Press onPress={() => setAttempt(n => n + 1)} style={{ marginTop: 12, height: 44, borderRadius: 14, borderWidth: 1, borderColor: p.line, alignItems: 'center', justifyContent: 'center' }}>
              <T size="sm">Try again</T>
            </Press>
          </View>
        )}
        {!!text && <View style={card}><AiText text={text} /></View>}
        {video && (
          <>
            <View style={card}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <T size="lg" tone="primary" display>Form score</T>
                <T size="3xl" leading="none" tone="primary">{video.formScore}<T size="sm" tone="muted">/10</T></T>
              </Row>
              <T size="sm" leading="relaxed" style={{ marginTop: 8 }}>{video.summary}</T>
              {(video.repCount > 0 || !!video.tempo) && (
                <T size="xs" tone="muted" style={{ marginTop: 8 }}>{[video.repCount > 0 ? `${video.repCount} reps` : '', video.tempo].filter(Boolean).join(' · ')}</T>
              )}
            </View>
            {video.corrections.length > 0 && (
              <View style={card}>
                <T size="lg" tone="primary" display>Fix first</T>
                {video.corrections.map((c, i) => (
                  <View key={i} style={{ marginTop: 12, flexDirection: 'row', gap: 10 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: sev[c.severity] ?? p.leaf }} />
                    <View style={{ flex: 1 }}>
                      <T size="sm" tone="primary">{c.issue}<T size="xs" tone="muted">{`  ${c.bodyPart} · ${c.timestampSec.toFixed(1)}s`}</T></T>
                      <T size="sm" leading="relaxed" style={{ marginTop: 2 }}>{c.fix}</T>
                    </View>
                  </View>
                ))}
              </View>
            )}
            {[['Doing well', video.strengths], ['Safety', video.safety], ['Cues', video.cues]].filter(([, list]) => (list as string[]).length > 0).map(([title, list]) => (
              <View key={title as string} style={card}>
                <AiText text={`## ${title}\n${(list as string[]).map(x => `- ${x}`).join('\n')}`} />
              </View>
            ))}
          </>
        )}

        <T size="sm" tone="muted" style={{ marginTop: 12 }}>{f.notLive}</T>
        <Grid cols={2} gap={3} style={{ marginTop: 16 }}>
          <Press onPress={onAgain} style={{ height: 56, borderRadius: 16, borderWidth: 1, borderColor: p.line, alignItems: 'center', justifyContent: 'center' }}><T>{f.retake}</T></Press>
          <Press onPress={() => void share()} style={{ height: 56, borderRadius: 16, backgroundColor: p.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
            <Share2 size={16} color={p.primaryFg} />
            <T tone="primaryFg">{shared ? f.shared : f.share}</T>
          </Press>
        </Grid>
      </ScrollView>
    </Layer>
  )
}
