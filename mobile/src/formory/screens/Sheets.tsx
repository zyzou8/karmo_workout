import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Image, NativeScrollEvent, NativeSyntheticEvent, ScrollView, TextInput, View, useWindowDimensions } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import Svg, { Circle } from 'react-native-svg'
import { Camera, Clock, Dumbbell, MessageCircle, Salad, UserRound } from 'lucide-react-native'
import {
  SEX_LABEL, ageFromBirthday, buildBodyAdvice, useFormory,
  type LengthUnit, type MealType, type Sex, type WeightUnit,
} from '../formory-store'
import { uiCopy } from '../ui-copy'
import {
  SEGMENT_PARTS, emptySeg, fillSeg, formatClock, optionalMacro, optionalNum, segNums, shiftLength, shiftMass, shiftSeg, showMass,
  type InBodyRead, type SegForm,
} from '../helpers'
import { Chip, Dashed, FONT, Field, Grid, Kicker, Outline, Press, Primary, Row, Sheet, T, TextButton, UnitField, alpha, usePalette } from '../ui'
import { API_BASE_URL } from '../../lib/api'
import { AiText, analyzeBody, analyzeMeal, friendlyError, splitData } from '../ai'

/* ---------------- Meal log (prototype `MealLog`) ---------------- */

export function MealLog({ onClose, onHome }: { onClose: () => void; onHome: () => void }) {
  const p = usePalette()
  const addMeal = useFormory(s => s.addMeal)
  const m = uiCopy(useFormory(s => s.locale)).meal
  const [view, setView] = useState<'form' | 'analysis' | 'saved'>('form')
  const [type, setType] = useState<MealType>('lunch')
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const [calories, setCalories] = useState('')
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [fat, setFat] = useState('')
  const [photoName, setPhotoName] = useState<string | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const locale = useFormory(s => s.locale)
  const goal = useFormory(s => s.profile.goal)
  const [aiText, setAiText] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const aiRun = useRef(0)

  useEffect(() => {
    if (view !== 'saved') return
    const timer = setTimeout(() => closeRef.current(), 800)
    return () => clearTimeout(timer)
  }, [view])

  const parsed = { calories: optionalMacro(calories), protein: optionalMacro(protein), carbs: optionalMacro(carbs), fat: optionalMacro(fat) }
  const macrosOk = Object.values(parsed).every(value => value !== 'bad')

  async function onPhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 })
    const asset = !res.canceled ? res.assets?.[0] : undefined
    if (!asset) return
    setPhotoName(asset.fileName ?? 'photo.jpg')
    setPhotoUrl(asset.uri)
  }

  async function runAnalysis() {
    const description = [name.trim(), note.trim()].filter(Boolean).join('. ')
    if (!photoUrl && !description) { setAiError('Add a photo or describe the meal first.'); setView('analysis'); return }
    const run = ++aiRun.current
    setView('analysis'); setAiText(''); setAiError(null); setAiBusy(true)
    try {
      const full = await analyzeMeal({ photo: photoUrl, description, mealType: type, goal, locale }, t => { if (run === aiRun.current) setAiText(t) })
      if (run !== aiRun.current) return
      const data = splitData(full).data
      if (data) {
        // Fill only what the user left blank: their own numbers win.
        const fill = (v: string, set: (x: string) => void, n: unknown) => { if (!v.trim() && typeof n === 'number' && Number.isFinite(n)) set(String(Math.round(n))) }
        fill(calories, setCalories, data.calories); fill(protein, setProtein, data.protein); fill(carbs, setCarbs, data.carbs); fill(fat, setFat, data.fat)
      }
    } catch (e) {
      if (run === aiRun.current) setAiError(friendlyError(e))
    } finally {
      if (run === aiRun.current) setAiBusy(false)
    }
  }

  function log() {
    if (!macrosOk) return
    const num = (v: number | null | 'bad') => (v === 'bad' ? null : v)
    const enteredCalories = num(parsed.calories)
    addMeal({
      name: name.trim() || m.thisMeal, note: note.trim(), type, low: enteredCalories ?? 0, high: enteredCalories ?? 0, photoName,
      calories: enteredCalories, protein: num(parsed.protein), carbs: num(parsed.carbs), fat: num(parsed.fat),
    })
    setView('saved')
  }

  if (view === 'saved') return <Sheet title={m.sheet} onClose={onClose}><T tone="leaf" style={{ marginTop: 16 }}>{m.saved}</T></Sheet>

  if (view === 'analysis') {
    return (
      <Sheet title={m.analysis} onClose={onClose}>
        <T size="sm" tone="muted">{[name.trim() || m.thisMeal, note.trim(), m.fromYou].filter(Boolean).join('. ')}</T>
        {photoUrl && <Image source={{ uri: photoUrl }} style={{ marginTop: 12, height: 144, width: '100%', borderRadius: 16 }} />}
        <View style={{ marginTop: 16, borderRadius: 16, backgroundColor: p.surface, padding: 16 }}>
          <Kicker>{m.analysis}</Kicker>
          {aiBusy && !aiText && (
            <Row gap={3} style={{ marginTop: 12 }}>
              <ActivityIndicator color={p.leaf} />
              <T size="sm" tone="muted" style={{ flex: 1 }}>{photoUrl ? 'Looking at your meal…' : 'Estimating your meal…'}</T>
            </Row>
          )}
          {!!aiText && <View style={{ marginTop: 8 }}><AiText text={splitData(aiText).body.trim()} /></View>}
          {aiError && (
            <>
              <T size="sm" style={{ marginTop: 8 }}>{aiError}</T>
              {(photoUrl || name.trim() || note.trim()) && <Outline onPress={() => void runAnalysis()} style={{ marginTop: 12 }}>Try again</Outline>}
            </>
          )}
        </View>
        {!aiBusy && [calories, protein, carbs, fat].some(v => v.trim()) && (
          <Grid cols={4} gap={2} style={{ marginTop: 12 }}>
            {[[m.calories, calories], [m.protein, protein], [m.carbs, carbs], [m.fat, fat]].map(([label, value]) => (
              <View key={label} style={{ borderRadius: 12, backgroundColor: p.surface, padding: 8 }}>
                <T size="xl" tone="primary" leading="none">{value.trim() || '—'}</T>
                <T size="11" tone="muted" style={{ marginTop: 4 }}>{label}</T>
              </View>
            ))}
          </Grid>
        )}
        <View style={{ marginTop: 16, gap: 8 }}>
          <Outline onPress={onHome}>{m.home}</Outline>
          <Outline onPress={() => setView('form')}>{m.edit}</Outline>
          <Primary disabled={!macrosOk || aiBusy} onPress={log}>{m.logResult}</Primary>
        </View>
      </Sheet>
    )
  }

  return (
    <Sheet title={m.sheet} onClose={onClose}>
      <T size="sm" tone="muted">{m.intro}</T>
      <T size="sm" tone="muted" style={{ marginTop: 16 }}>{m.type}</T>
      <Row gap={2} wrap style={{ marginTop: 8 }}>
        {([['breakfast', m.breakfast], ['lunch', m.lunch], ['dinner', m.dinner], ['snack', m.snack]] as const).map(([item, label]) => (
          <Chip key={item} on={type === item} onPress={() => setType(item)}>{label}</Chip>
        ))}
      </Row>
      <View style={{ marginTop: 16 }}><Field label={m.name} value={name} onChange={setName} inputMode="text" /></View>
      <T size="sm" tone="muted" style={{ marginTop: 12 }}>{m.describe}</T>
      <TextInput value={note} onChangeText={setNote} multiline numberOfLines={3}
        style={{ marginTop: 4, minHeight: 88, borderRadius: 16, borderWidth: 1, borderColor: p.line, backgroundColor: p.surface, paddingHorizontal: 16, paddingVertical: 12, color: p.fg, fontFamily: FONT.sans, fontSize: 16, textAlignVertical: 'top' }} />
      <T size="sm" tone="muted" style={{ marginTop: 16 }}>{m.optional}</T>
      <Grid cols={2} gap={3} style={{ marginTop: 8 }}>
        <Field label={m.calories} value={calories} onChange={setCalories} />
        <Field label={m.protein} value={protein} onChange={setProtein} />
        <Field label={m.carbs} value={carbs} onChange={setCarbs} />
        <Field label={m.fat} value={fat} onChange={setFat} />
      </Grid>
      <Dashed onPress={() => void onPhoto()} style={{ marginTop: 16 }}>
        <Camera size={16} color={p.leaf} />
        <T tone="leaf" lines={1}>{photoName ? photoName : m.attach}</T>
      </Dashed>
      {photoUrl && <Image source={{ uri: photoUrl }} style={{ marginTop: 12, height: 144, width: '100%', borderRadius: 16 }} />}
      <Grid cols={2} gap={2} style={{ marginTop: 16 }}>
        <Primary disabled={!macrosOk} onPress={log}>{m.log}</Primary>
        <Outline height={56} disabled={!macrosOk} onPress={() => void runAnalysis()}>{m.analysis}</Outline>
      </Grid>
    </Sheet>
  )
}

/* ---------------- Rest timer (prototype `RestTimer` + `RestRing`) ---------------- */

export function RestTimer({ onClose }: { onClose: () => void }) {
  const p = usePalette()
  const restEndsAt = useFormory(s => s.restEndsAt)
  const restPaused = useFormory(s => s.restPaused)
  const restTotal = useFormory(s => s.restTotal)
  const startRest = useFormory(s => s.startRest)
  const setRestLength = useFormory(s => s.setRestLength)
  const adjustRest = useFormory(s => s.adjustRest)
  const pauseRest = useFormory(s => s.pauseRest)
  const resumeRest = useFormory(s => s.resumeRest)
  const clearRest = useFormory(s => s.clearRest)
  const r = uiCopy(useFormory(s => s.locale)).rest
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])

  const left = restEndsAt ? Math.max(0, Math.ceil((restEndsAt - now) / 1000)) : 0
  const running = Boolean(restEndsAt && left > 0)
  const paused = restPaused != null && restPaused > 0
  const done = Boolean(restEndsAt && left === 0 && !paused)
  const shown = running ? left : paused ? (restPaused as number) : done ? 0 : restTotal
  const ratio = running || paused ? shown / Math.max(restTotal, 1) : done ? 0 : 1
  const label = running ? r.resting : paused ? r.paused : done ? r.done : r.ready

  return (
    <Sheet title={r.sheet} onClose={onClose}>
      <RestRing ratio={ratio} time={formatClock(shown)} label={label} />
      <Row gap={2} style={{ marginTop: 20 }}>
        {[60, 90, 120].map(sec => (
          <Chip key={sec} on={restTotal === sec && !running && !paused} onPress={() => { if (!running && !paused) setRestLength(sec) }}>{sec}s</Chip>
        ))}
      </Row>
      <Grid cols={2} gap={2} style={{ marginTop: 12 }}>
        <Outline onPress={() => adjustRest(-5)}>−5s</Outline>
        <Outline onPress={() => adjustRest(5)}>+5s</Outline>
      </Grid>
      <Outline height={56} disabled={!running && !paused} onPress={() => (paused ? resumeRest() : pauseRest())} style={{ marginTop: 12 }}>{paused ? r.resume : r.pause}</Outline>
      <Grid cols={2} gap={2} style={{ marginTop: 12 }}>
        <Primary onPress={() => startRest(restTotal || 90)}>
          <Clock size={16} color={p.primaryFg} />
          <T tone="primaryFg">{running || paused ? r.restart : r.start}</T>
        </Primary>
        <Outline height={56} onPress={clearRest}>{r.clear}</Outline>
      </Grid>
    </Sheet>
  )
}

function RestRing({ ratio, time, label }: { ratio: number; time: string; label: string }) {
  const p = usePalette()
  const size = 220, stroke = 16
  const rad = (size - stroke) / 2
  const c = 2 * Math.PI * rad
  const dash = c * Math.min(1, Math.max(0, ratio))
  return (
    <View style={{ alignSelf: 'center', width: 224, height: 224, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={224} height={224} viewBox={`0 0 ${size} ${size}`} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke={p.line} strokeWidth={stroke} />
        {dash > 0 && (
          <Circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke={p.primary} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={ratio >= 1 ? undefined : `${dash} ${c - dash}`} />
        )}
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <T size="5xl" tone="primary" display>{time}</T>
        <T size="sm" tone="muted" style={{ marginTop: 4 }}>{label}</T>
      </View>
    </View>
  )
}

/* ---------------- Weight log (prototype `BodySheet`) ---------------- */

/** Read an InBody sheet with AI on the server. */
async function readInBody(uri: string): Promise<{ ok: true; read: InBodyRead } | { ok: false; error: string }> {
  const form = new FormData()
  // @ts-expect-error React Native FormData file
  form.append('image', { uri, name: 'inbody.jpg', type: 'image/jpeg' })
  try {
    const res = await fetch(`${API_BASE_URL}/api/read-inbody`, { method: 'POST', body: form, credentials: 'include' })
    const json = await res.json().catch(() => ({}))
    if (!res.ok || !json.read) return { ok: false, error: json.error || 'Could not read that photo. Type the numbers.' }
    return { ok: true, read: json.read as InBodyRead }
  } catch {
    return { ok: false, error: 'Could not read that photo. Type the numbers.' }
  }
}

export function BodySheet({ onClose }: { onClose: () => void }) {
  const p = usePalette()
  const units = useFormory(s => s.units)
  const setUnits = useFormory(s => s.setUnits)
  const weighIns = useFormory(s => s.weighIns)
  const addWeighIn = useFormory(s => s.addWeighIn)
  const updateWeighIn = useFormory(s => s.updateWeighIn)
  const updateProfile = useFormory(s => s.updateProfile)
  const [weight, setWeight] = useState('')
  const [muscle, setMuscle] = useState('')
  const [fatPct, setFatPct] = useState('')
  const [lean, setLean] = useState<SegForm>(emptySeg)
  const [fat, setFat] = useState<SegForm>(emptySeg)
  const [photoName, setPhotoName] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [fromSheet, setFromSheet] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const [mass, setMass] = useState<WeightUnit>(units.weight)
  const [muscleUnit, setMuscleUnit] = useState<WeightUnit>(units.weight)
  const [leanUnit, setLeanUnit] = useState<WeightUnit>(units.weight)
  const [fatUnit, setFatUnit] = useState<WeightUnit>(units.weight)

  useEffect(() => {
    if (!done) return
    const timer = setTimeout(() => closeRef.current(), 800)
    return () => clearTimeout(timer)
  }, [done])

  const numbersOk = [weight, muscle, fatPct, ...Object.values(lean), ...Object.values(fat)].every(
    value => value.trim() === '' || (Number.isFinite(Number(value)) && Number(value) >= 0),
  )

  function clearForm() {
    setWeight(''); setMuscle(''); setFatPct(''); setLean(emptySeg()); setFat(emptySeg()); setPhotoName(null); setNote(null)
    setFromSheet(false); setEditingId(null); setDone(false)
  }

  function loadEntry(entry: (typeof weighIns)[number]) {
    const from = entry.unit
    setWeight(showMass(entry.weight, from, mass))
    setMuscle(showMass(entry.skeletalMuscle ?? null, from, muscleUnit))
    setFatPct(entry.bodyFat == null ? '' : String(entry.bodyFat))
    setLean(entry.lean ? fillSeg(entry.lean, from, leanUnit) : emptySeg())
    setFat(entry.fat ? fillSeg(entry.fat, from, fatUnit) : emptySeg())
    setPhotoName(null); setNote(null); setFromSheet(entry.source === 'inbody'); setEditingId(entry.id); setDone(false)
  }

  async function onPhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.72 })
    const asset = !res.canceled ? res.assets?.[0] : undefined
    if (!asset) return
    setPhotoName(asset.fileName ?? 'InBody photo')
    setReading(true)
    setNote(null)
    try {
      const result = await readInBody(asset.uri)
      if (!result.ok) { setNote(result.error); return }
      const read = result.read
      if (read.weight != null) setWeight(showMass(read.weight, read.unit, mass))
      if (read.skeletalMuscle != null) setMuscle(showMass(read.skeletalMuscle, read.unit, muscleUnit))
      if (read.bodyFatPercent != null) setFatPct(String(read.bodyFatPercent))
      setLean(fillSeg(read.lean, read.unit, leanUnit))
      setFat(fillSeg(read.fat, read.unit, fatUnit))
      setFromSheet(true)
      setNote(read.unit && read.unit !== mass
        ? `Filled from the photo and converted from ${read.unit} to ${mass}. Check every number.`
        : 'Filled from the photo. Check every number before you save. Blank boxes were not on the sheet.')
    } catch {
      setNote('Could not read that photo. Type the numbers.')
    } finally {
      setReading(false)
    }
  }

  function save() {
    if (!numbersOk || !(Number(weight) > 0)) return
    const entry = {
      weight: Number(weight), unit: mass,
      skeletalMuscle: muscle.trim() ? Number(shiftMass(muscle, muscleUnit, mass)) : null,
      bodyFat: optionalNum(fatPct),
      lean: segNums(shiftSeg(lean, leanUnit, mass)),
      fat: segNums(shiftSeg(fat, fatUnit, mass)),
      source: fromSheet ? ('inbody' as const) : ('typed' as const),
    }
    if (editingId) updateWeighIn(editingId, entry)
    else addWeighIn(entry)
    const rows = useFormory.getState().weighIns
    const latest = rows.reduce((best, row) => (new Date(row.at) > new Date(best.at) ? row : best))
    const savedId = editingId ?? rows[0]?.id
    if (latest && latest.id === savedId) {
      updateProfile({ weight: String(Math.round(entry.weight * 10) / 10) })
      setUnits({ weight: mass })
    }
    setDone(true)
  }

  return (
    <Sheet title="Weight log" onClose={onClose}>
      <T size="sm" tone="muted">Weight is required. Skeletal muscle, body fat, and both segmental analyses are optional.</T>
      <T size="lg" tone="primary" display style={{ marginTop: 20 }}>History</T>
      {weighIns.length === 0 ? <T size="sm" tone="muted" style={{ marginTop: 8 }}>No weigh-ins yet.</T> : (
        <View style={{ marginTop: 8, gap: 8 }}>
          {weighIns.map(entry => (
            <Press key={entry.id} onPress={() => loadEntry(entry)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: editingId === entry.id ? p.sage : p.surface }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T size="sm" tone="muted">{new Date(entry.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</T>
                <T tone="primary" style={{ marginTop: 4 }}>
                  {entry.weight} {entry.unit}
                  {entry.skeletalMuscle != null ? ` · muscle ${entry.skeletalMuscle}` : ''}
                  {entry.bodyFat != null ? ` · fat ${entry.bodyFat}%` : ''}
                </T>
              </View>
              <T size="sm" tone="leaf">Edit</T>
            </Press>
          ))}
        </View>
      )}
      {editingId && <Press onPress={clearForm} style={{ marginTop: 12 }}><T size="sm" tone="leaf">New entry</T></Press>}
      <Dashed onPress={() => void onPhoto()} disabled={reading || done} style={{ marginTop: 16 }}>
        <Camera size={16} color={p.leaf} />
        <T tone="leaf" lines={1}>{reading ? 'Reading sheet' : photoName ? photoName : 'Upload InBody record'}</T>
      </Dashed>
      {note && <T size="sm" tone="leaf" style={{ marginTop: 12 }}>{note}</T>}
      <View style={{ marginTop: 16, gap: 12 }}>
        <UnitField label="Weight" value={weight} onChange={setWeight} options={['kg', 'lb']} unit={mass}
          onUnit={next => { const unit = next as WeightUnit; if (unit === mass) return; setWeight(v => shiftMass(v, mass, unit)); setMass(unit) }} />
        <UnitField label="Skeletal muscle (optional)" value={muscle} onChange={setMuscle} options={['kg', 'lb']} unit={muscleUnit}
          onUnit={next => { const unit = next as WeightUnit; if (unit === muscleUnit) return; setMuscle(v => shiftMass(v, muscleUnit, unit)); setMuscleUnit(unit) }} />
        <Field label="Body fat (%, optional)" value={fatPct} onChange={setFatPct} />
      </View>
      <SegmentFields title="Segmental lean" unit={leanUnit} values={lean} onChange={setLean}
        onUnit={unit => { if (unit === leanUnit) return; setLean(seg => shiftSeg(seg, leanUnit, unit)); setLeanUnit(unit) }} />
      <SegmentFields title="Segmental fat" unit={fatUnit} values={fat} onChange={setFat}
        onUnit={unit => { if (unit === fatUnit) return; setFat(seg => shiftSeg(seg, fatUnit, unit)); setFatUnit(unit) }} />
      {!numbersOk && <T size="sm" tone="leaf" style={{ marginTop: 12 }}>Use numbers only. Leave a box blank if you do not have it.</T>}
      {done ? <T tone="leaf" style={{ marginTop: 16 }}>Saved.</T> : (
        <Primary style={{ marginTop: 16 }} disabled={reading || !numbersOk || !(Number(weight) > 0)} onPress={save}>{editingId ? 'Save changes' : 'Log weigh-in'}</Primary>
      )}
    </Sheet>
  )
}

function SegmentFields({ title, unit, onUnit, values, onChange }: { title: string; unit: WeightUnit; onUnit: (u: WeightUnit) => void; values: SegForm; onChange: (n: SegForm) => void }) {
  const p = usePalette()
  return (
    <View style={{ marginTop: 20 }}>
      <Row gap={3} style={{ justifyContent: 'space-between' }}>
        <T size="lg" tone="primary" display>{title}</T>
        <View style={{ flexDirection: 'row', height: 40, borderRadius: 16, backgroundColor: p.surface, padding: 4 }}>
          {(['kg', 'lb'] as const).map(option => (
            <Press key={option} onPress={() => onUnit(option)} style={{ height: '100%', borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: option === unit ? p.primary : 'transparent' }}>
              <T size="sm" tone={option === unit ? 'primaryFg' : 'muted'}>{option}</T>
            </Press>
          ))}
        </View>
      </Row>
      <T size="sm" tone="muted" style={{ marginTop: 4 }}>Optional. Leave a part blank if you do not have it.</T>
      <Grid cols={2} gap={3} style={{ marginTop: 8 }}>
        {SEGMENT_PARTS.map(([key, label]) => (
          <Field key={key} label={label} value={values[key]} onChange={next => onChange({ ...values, [key]: next })} />
        ))}
      </Grid>
    </View>
  )
}

/* ---------------- Body analysis (prototype `AdviceSheet`) ---------------- */

function segmentLine(seg: { rightArm: number | null; leftArm: number | null; trunk: number | null; rightLeg: number | null; leftLeg: number | null } | null | undefined, unit: string) {
  if (!seg) return ''
  const parts = ([['Right arm', seg.rightArm], ['Left arm', seg.leftArm], ['Trunk', seg.trunk], ['Right leg', seg.rightLeg], ['Left leg', seg.leftLeg]] as const).filter(part => part[1] != null)
  if (!parts.length) return ''
  return `${parts.map(([label, value]) => `${label} ${value}`).join(', ')} ${unit}`
}

export function AdviceSheet({ onClose }: { onClose: () => void }) {
  const p = usePalette()
  const profile = useFormory(s => s.profile)
  const units = useFormory(s => s.units)
  const weighIns = useFormory(s => s.weighIns)
  const latest = weighIns.reduce<(typeof weighIns)[number] | null>((best, row) => (!best || new Date(row.at) > new Date(best.at) ? row : best), null)
  const [sex, setSex] = useState<Sex>(profile.sex)
  const lived = ageFromBirthday(profile.birthday ?? '')
  const [age, setAge] = useState(lived != null ? String(lived) : profile.age)
  const [height, setHeight] = useState(profile.height)
  const [weight, setWeight] = useState(latest ? showMass(latest.weight, latest.unit, units.weight) : profile.weight)
  const [lengthUnit, setLengthUnit] = useState<LengthUnit>(units.length)
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(units.weight)
  const [muscleUnit, setMuscleUnit] = useState<WeightUnit>(units.weight)
  const [muscle, setMuscle] = useState(latest?.skeletalMuscle != null ? showMass(latest.skeletalMuscle, latest.unit, units.weight) : '')
  const [fatPct, setFatPct] = useState(latest?.bodyFat != null ? String(latest.bodyFat) : '')
  const [photoName, setPhotoName] = useState<string | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [view, setView] = useState<'form' | 'output'>('form')
  const [advice, setAdvice] = useState<ReturnType<typeof buildBodyAdvice> | null>(null)
  const [energyHelp, setEnergyHelp] = useState(false)
  const [aiText, setAiText] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const aiRun = useRef(0)
  const locale = useFormory(s => s.locale)
  const setTarget = useFormory(s => s.setNutritionTarget)
  const ageNum = Number(age)
  const fatOk = fatPct.trim() === '' || (Number.isFinite(Number(fatPct)) && Number(fatPct) >= 0 && Number(fatPct) <= 70)
  const muscleOk = muscle.trim() === '' || (Number.isFinite(Number(muscle)) && Number(muscle) >= 0)
  const ready = Number.isInteger(ageNum) && ageNum >= 13 && ageNum <= 100 && Number(height) > 0 && Number(weight) > 0 && fatOk && muscleOk

  async function onPhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 })
    const asset = !res.canceled ? res.assets?.[0] : undefined
    if (!asset) return
    setPhotoName(asset.fileName ?? 'photo.jpg')
    setPhotoUrl(asset.uri)
  }

  const leanLine = segmentLine(latest?.lean, latest?.unit ?? units.weight)
  const fatLine = segmentLine(latest?.fat, latest?.unit ?? units.weight)

  function analyze() {
    if (!ready) return
    const next = buildBodyAdvice({
      sex, age: ageNum, height: Number(height), heightUnit: lengthUnit, weight: Number(weight), weightUnit,
      bodyFat: fatPct.trim() ? Number(fatPct) : null,
      muscle: muscle.trim() ? Number(shiftMass(muscle, muscleUnit, weightUnit)) : null,
      goal: profile.goal, days: Number(profile.daysPerWeek) || 3, equipment: profile.equipment, fitness: profile.fitness,
    })
    setTarget(next.target)
    setAdvice(next)
    setView('output')
    void runAi()
  }

  async function runAi() {
    const run = ++aiRun.current
    const toKg = (v: number, u: WeightUnit) => (u === 'lb' ? v / 2.20462 : v)
    setAiBusy(true); setAiError(null); setAiText('')
    try {
      await analyzeBody({
        age: ageNum,
        heightCm: lengthUnit === 'in' ? Number(height) * 2.54 : Number(height),
        weightKg: toKg(Number(weight), weightUnit),
        sex, fitness: profile.fitness, goal: profile.goal, days: Number(profile.daysPerWeek) || 3, equipment: profile.equipment,
        bodyFat: fatPct.trim() ? Number(fatPct) : null,
        muscleKg: muscle.trim() ? toKg(Number(muscle), muscleUnit) : null,
        locale, photo: photoUrl,
      }, t => { if (run === aiRun.current) setAiText(t) })
    } catch (e) {
      if (run === aiRun.current) setAiError(friendlyError(e))
    } finally {
      if (run === aiRun.current) setAiBusy(false)
    }
  }

  const card = { marginTop: 12, borderRadius: 16, backgroundColor: p.surface, padding: 16 }

  if (view === 'output' && advice) {
    const plan = advice.target.calories - advice.tdee
    return (
      <Sheet title="AI analysis" onClose={onClose}>
        {photoUrl && <Image source={{ uri: photoUrl }} style={{ height: 220, width: '100%', borderRadius: 16, marginBottom: 12 }} resizeMode="cover" />}
        <View style={[card, { marginTop: 0 }]}>
          <T size="lg" tone="primary" display>Body form</T>
          <T size="sm" leading="relaxed" style={{ marginTop: 8 }}>{advice.form}</T>
        </View>
        <View style={card}>
          {aiBusy && !aiText && (
            <Row gap={3}>
              <ActivityIndicator color={p.leaf} />
              <T size="sm" tone="muted" style={{ flex: 1 }}>{photoUrl ? 'Reading your photo and building your plan…' : 'Building your plan…'}</T>
            </Row>
          )}
          {!!aiText && <AiText text={splitData(aiText).body.trim()} />}
          {aiError && (
            <>
              <T size="sm">{aiError}</T>
              <Outline onPress={() => void runAi()} style={{ marginTop: 12 }}>Try again</Outline>
            </>
          )}
        </View>
        <View style={card}>
          <Row gap={3} style={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <T size="lg" tone="primary" display>Energy</T>
            <Press label="Explain BMR, TDEE, and surplus" onPress={() => setEnergyHelp(open => !open)}
              style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: p.line, alignItems: 'center', justifyContent: 'center' }}>
              <T size="sm">?</T>
            </Press>
          </Row>
          {energyHelp && (
            <View style={{ marginTop: 12, gap: 8 }}>
              {[
                ['BMR. ', 'Basal metabolic rate. The kcal your body uses at rest, from age, sex, height, and weight.'],
                ['TDEE. ', 'Total daily energy expenditure. BMR times your training days. This is maintenance for a normal day.'],
                ['Surplus. ', 'The eating target minus TDEE. This is the plan for an average day. A plus means eat above maintenance. A minus is a deficit.'],
                ['Today. ', 'Home uses food minus a quiet day (BMR × 1.2) minus the workout you logged. The workout is not added on top of TDEE, or training would count twice.'],
              ].map(([head, text]) => <T key={head} size="sm" leading="relaxed"><T size="sm" tone="primary">{head}</T>{text}</T>)}
            </View>
          )}
          <Grid cols={3} gap={2} style={{ marginTop: 12 }}>
            {[['BMR', String(advice.bmr), 'Rest'], ['TDEE', String(advice.tdee), 'Average day'], ['Plan', `${plan > 0 ? '+' : ''}${plan}`, 'Target − TDEE']].map(([k, v, s]) => (
              <View key={k}>
                <T size="xs" tone="muted">{k}</T>
                <T size="2xl" leading="none" style={{ marginTop: 4 }}>{v}</T>
                <T size="11" tone="muted" style={{ marginTop: 4 }}>{s}</T>
              </View>
            ))}
          </Grid>
          <T size="sm" tone="muted" style={{ marginTop: 12 }}>kcal. This plan does not add today's workout. Home shows that separately.</T>
        </View>
        <View style={card}>
          <T size="lg" tone="primary" display>Nutrition suggestion</T>
          <T size="sm" leading="relaxed" style={{ marginTop: 8 }}>{advice.nutrition}</T>
          <T size="sm" tone="leaf" style={{ marginTop: 12 }}>Protein target {advice.target.protein} g. Today shows eaten / {advice.target.protein} g.</T>
        </View>
        {aiError && (
          <View style={card}>
            <T size="lg" tone="primary" display>Workout plan</T>
            <T size="sm" leading="relaxed" style={{ marginTop: 8 }}>{advice.workout}</T>
          </View>
        )}
        <Outline onPress={() => setView('form')} style={{ marginTop: 16 }}>Edit numbers</Outline>
      </Sheet>
    )
  }

  return (
    <Sheet title="Body analysis (Advice)" onClose={onClose}>
      <T size="sm" tone="muted">Filled from your account{latest ? ' and latest weigh-in' : ''}. Changes here stay on this check. They do not change your account.</T>
      <View style={{ marginTop: 16, gap: 12 }}>
        <T size="sm" tone="muted">Sex</T>
        <Row gap={2} wrap style={{ marginTop: -4 }}>
          {(Object.keys(SEX_LABEL) as Sex[]).map(key => <Chip key={key} on={sex === key} onPress={() => setSex(key)}>{SEX_LABEL[key]}</Chip>)}
        </Row>
        <Field label="Age" value={age} onChange={setAge} inputMode="numeric" />
        <UnitField label="Height" value={height} onChange={setHeight} options={['cm', 'in']} unit={lengthUnit}
          onUnit={next => { const unit = next as LengthUnit; setHeight(v => shiftLength(v, lengthUnit, unit)); setLengthUnit(unit) }} />
        <UnitField label="Weight" value={weight} onChange={setWeight} options={['kg', 'lb']} unit={weightUnit}
          onUnit={next => { const unit = next as WeightUnit; setWeight(v => shiftMass(v, weightUnit, unit)); setWeightUnit(unit) }} />
        <UnitField label="Skeletal muscle (optional)" value={muscle} onChange={setMuscle} options={['kg', 'lb']} unit={muscleUnit}
          onUnit={next => { const unit = next as WeightUnit; setMuscle(v => shiftMass(v, muscleUnit, unit)); setMuscleUnit(unit) }} />
        <Field label="Body fat (%, optional)" value={fatPct} onChange={setFatPct} />
      </View>
      {(leanLine || fatLine) ? (
        <View style={{ marginTop: 16, borderRadius: 16, backgroundColor: p.surface, padding: 16 }}>
          <T size="sm" tone="muted">From your latest weigh-in</T>
          {leanLine ? <T size="sm" style={{ marginTop: 8 }}>Segmental lean: {leanLine}</T> : null}
          {fatLine ? <T size="sm" style={{ marginTop: 4 }}>Segmental fat: {fatLine}</T> : null}
        </View>
      ) : null}
      <Dashed onPress={() => void onPhoto()} style={{ marginTop: 16 }}>
        <Camera size={16} color={p.leaf} />
        <T tone="leaf" lines={1}>{photoName ?? 'Upload a photo'}</T>
      </Dashed>
      {photoUrl && <Image source={{ uri: photoUrl }} style={{ marginTop: 12, height: 144, width: '100%', borderRadius: 16 }} />}
      <Primary style={{ marginTop: 16 }} disabled={!ready} onPress={analyze}>AI analysis</Primary>
      {!ready && <T size="sm" tone="muted" style={{ marginTop: 8 }}>Age 13 to 100, plus a height and weight, before analysis.</T>}
    </Sheet>
  )
}

/* ---------------- App intro (prototype `AppIntro`) ---------------- */

const INTRO = [
  { title: 'One profile', body: 'Your name, goal, and equipment stay on this device. Form, food, and the log all use the same profile.', icon: UserRound },
  { title: 'Form camera', body: 'Film one set, then read a cue. The cue is an AI note. Upload is not a live coach in your ear.', icon: Camera },
  { title: 'Train and rest', body: 'Log the sets you did. Start a rest timer between them. Pause it, or nudge it by 5 seconds.', icon: Dumbbell },
  { title: 'Meals', body: 'Log the meal in your own words, or attach a photo. Type the nutrition if you know it, or tap Analysis and the AI estimates it for you.', icon: Salad },
  { title: 'Insight and coach', body: 'Charts only use what you logged. The coach explains training. It does not diagnose.', icon: MessageCircle },
]

export function AppIntro({ onDone, doneLabel }: { onDone: () => void; doneLabel: string }) {
  const p = usePalette()
  const { width: screen } = useWindowDimensions()
  const scroller = useRef<{ scrollTo: (o: { x: number; animated: boolean }) => void } | null>(null)
  const [page, setPage] = useState(0)
  const pageWidth = screen - 32 - 40 // p-4 outside, px-5 inside
  const last = page === INTRO.length - 1

  function go(index: number) {
    const next = Math.max(0, Math.min(INTRO.length - 1, index))
    scroller.current?.scrollTo({ x: next * pageWidth, animated: true })
    setPage(next)
  }
  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / pageWidth))

  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 30, justifyContent: 'flex-end', padding: 16, backgroundColor: alpha('#2d3621', 0.4) }}>
      <View style={{ borderRadius: 24, backgroundColor: p.bg, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 }}>
        <Kicker>How SolidRep works</Kicker>
        <ScrollView ref={scroller as never} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScrollEnd} style={{ marginTop: 16 }}>
          {INTRO.map(item => {
            const Icon = item.icon
            return (
              <View key={item.title} style={{ width: pageWidth }}>
                <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={24} color={p.primary} />
                </View>
                <T size="3xl" tone="primary" display style={{ marginTop: 16 }}>{item.title}</T>
                <T tone="muted" leading="relaxed" style={{ marginTop: 12, minHeight: 96 }}>{item.body}</T>
              </View>
            )
          })}
        </ScrollView>
        <Row style={{ marginTop: 8, justifyContent: 'space-between' }}>
          <Row gap={1}>
            {INTRO.map((item, index) => (
              <Press key={item.title} label={`Page ${index + 1}`} onPress={() => go(index)}
                style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: index === page ? p.primary : p.line }}><View /></Press>
            ))}
          </Row>
          <T size="sm" tone="muted">{last ? "That's the tour" : 'Swipe for more'}</T>
        </Row>
        <View style={{ marginTop: 16, gap: 8 }}>
          <Primary onPress={() => (last ? onDone() : go(page + 1))}>{last ? doneLabel : 'Next'}</Primary>
          {!last && <TextButton onPress={onDone}>Skip</TextButton>}
        </View>
      </View>
    </View>
  )
}
