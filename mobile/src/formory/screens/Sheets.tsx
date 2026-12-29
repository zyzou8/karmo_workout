import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Image, TextInput, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import Svg, { Circle } from 'react-native-svg'
import { Camera, Clock, Image as ImageIcon } from 'lucide-react-native'
import {
  ageFromBirthday, buildBodyAdvice, useFormory,
  type LengthUnit, type MealType, type Sex, type WeightUnit,
} from '../formory-store'
import { uiCopy } from '../ui-copy'
import {
  SEGMENT_PARTS, emptySeg, fillSeg, formatClock, optionalMacro, optionalNum, segNums, shiftLength, shiftMass, shiftSeg, showMass,
  type InBodyRead, type SegForm,
} from '../helpers'
import { Chip, Dashed, FONT, Field, Grid, Outline, Press, Primary, Row, Sheet, T, TextButton, UnitField, usePalette } from '../ui'
import { useX } from '../extra-copy'
import { ChipField } from './Me'
import { API_BASE_URL } from '../../lib/api'
import { AiText, analyzeBody, analyzeMeal, friendlyError, makeMealIcon, splitData } from '../ai'

/* ---------------- Meal log (prototype `MealLog`) ---------------- */

export function MealLog({ onClose, onHome }: { onClose: () => void; onHome: () => void }) {
  const p = usePalette()
  const addMeal = useFormory(s => s.addMeal)
  const updateMeal = useFormory(s => s.updateMeal)
  const m = uiCopy(useFormory(s => s.locale)).meal
  const x = useX()
  const [view, setView] = useState<'form' | 'analysis' | 'saved'>('form')
  const [type, setType] = useState<MealType>(mealTypeNow)
  const [manual, setManual] = useState(false)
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

  async function onPhoto(source: 'camera' | 'library') {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync()
      if (!perm.granted) return
    }
    const res = source === 'camera'
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 })
    const asset = !res.canceled ? res.assets?.[0] : undefined
    if (!asset) return
    setPhotoName(asset.fileName ?? 'photo.jpg')
    setPhotoUrl(asset.uri)
  }

  async function runAnalysis() {
    const description = [name.trim(), note.trim()].filter(Boolean).join('. ')
    if (!photoUrl && !description) { setAiError(x.meal.needInput); setView('analysis'); return }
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
    const mealId = addMeal({
      name: name.trim() || note.trim().slice(0, 60) || m.thisMeal, note: note.trim(), type, low: enteredCalories ?? 0, high: enteredCalories ?? 0, photoName,
      calories: enteredCalories, protein: num(parsed.protein), carbs: num(parsed.carbs), fat: num(parsed.fat),
      icon: null, iconPending: true,
    })
    // Its own icon: the photo, or a picture drawn from the description. Runs after the sheet closes.
    const description = [name.trim(), note.trim()].filter(Boolean).join('. ')
    void makeMealIcon(photoUrl, description, type).then(icon => updateMeal(mealId, { icon, iconPending: false }))
    setView('saved')
  }

  if (view === 'saved') return <Sheet title={m.sheet} onClose={onClose}><T tone="leaf" style={{ marginTop: 16 }}>{x.common.saved}</T></Sheet>

  if (view === 'analysis') {
    return (
      <Sheet title={m.analysis} onClose={onClose}>
        {photoUrl && <Image source={{ uri: photoUrl }} style={{ height: 144, width: '100%', borderRadius: 16 }} />}
        <View style={{ marginTop: photoUrl ? 12 : 0, borderRadius: 16, backgroundColor: p.surface, padding: 16 }}>
          {aiBusy && !aiText && (
            <Row gap={3}>
              <ActivityIndicator color={p.leaf} />
              <T size="sm" tone="muted" style={{ flex: 1 }}>{photoUrl ? x.meal.looking : x.meal.estimating}</T>
            </Row>
          )}
          {!!aiText && <AiText text={splitData(aiText).body.trim()} />}
          {aiError && (
            <>
              <T size="sm">{aiError}</T>
              {(photoUrl || name.trim() || note.trim()) && <Outline onPress={() => void runAnalysis()} style={{ marginTop: 12 }}>{x.common.tryAgain}</Outline>}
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
          <Primary disabled={!macrosOk || aiBusy} onPress={log}>{x.meal.logIt}</Primary>
          <Outline onPress={() => { setManual(true); setView('form') }}>{x.meal.editNumbers}</Outline>
        </View>
      </Sheet>
    )
  }

  const canAnalyze = !!photoUrl || !!note.trim() || !!name.trim()
  return (
    <Sheet title={m.sheet} onClose={onClose}>
      <Row gap={2} wrap>
        {([['breakfast', m.breakfast], ['lunch', m.lunch], ['dinner', m.dinner], ['snack', m.snack]] as const).map(([item, label]) => (
          <Chip key={item} on={type === item} onPress={() => setType(item)}>{label}</Chip>
        ))}
      </Row>
      {photoUrl ? (
        <Press onPress={() => void onPhoto('library')} style={{ marginTop: 16 }}>
          <Image source={{ uri: photoUrl }} style={{ height: 180, width: '100%', borderRadius: 16 }} />
        </Press>
      ) : (
        <Grid cols={2} gap={2} style={{ marginTop: 16 }}>
          <Dashed onPress={() => void onPhoto('camera')} style={{ height: 96 }}>
            <Camera size={18} color={p.leaf} />
            <T tone="leaf">{x.meal.take}</T>
          </Dashed>
          <Dashed onPress={() => void onPhoto('library')} style={{ height: 96 }}>
            <ImageIcon size={18} color={p.leaf} />
            <T tone="leaf">{x.meal.choose}</T>
          </Dashed>
        </Grid>
      )}
      <TextInput value={note} onChangeText={setNote} multiline numberOfLines={2} placeholder={x.meal.describe} placeholderTextColor={p.muted}
        style={{ marginTop: 12, minHeight: 64, borderRadius: 16, borderWidth: 1, borderColor: p.line, backgroundColor: p.surface, paddingHorizontal: 16, paddingVertical: 12, color: p.fg, fontFamily: FONT.sans, fontSize: 16, textAlignVertical: 'top' }} />
      <Primary style={{ marginTop: 16 }} disabled={!canAnalyze || !macrosOk} onPress={() => void runAnalysis()}>{x.meal.analyze}</Primary>
      <TextButton onPress={() => setManual(v => !v)}>{manual ? x.meal.hideManual : x.meal.manual}</TextButton>
      {manual && (
        <>
          <Field label={m.name} value={name} onChange={setName} inputMode="text" />
          <Grid cols={2} gap={3} style={{ marginTop: 12 }}>
            <Field label={m.calories} value={calories} onChange={setCalories} />
            <Field label={m.protein} value={protein} onChange={setProtein} />
            <Field label={m.carbs} value={carbs} onChange={setCarbs} />
            <Field label={m.fat} value={fat} onChange={setFat} />
          </Grid>
          <Outline height={56} style={{ marginTop: 16 }} disabled={!macrosOk} onPress={log}>{m.log}</Outline>
        </>
      )}
    </Sheet>
  )
}

/** Breakfast, lunch, dinner or snack from the time of day. */
function mealTypeNow(): MealType {
  const h = new Date().getHours()
  return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 21 ? 'dinner' : 'snack'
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
async function readInBody(uri: string, failText: string): Promise<{ ok: true; read: InBodyRead } | { ok: false; error: string }> {
  const form = new FormData()
  // @ts-expect-error React Native FormData file
  form.append('image', { uri, name: 'inbody.jpg', type: 'image/jpeg' })
  try {
    const res = await fetch(`${API_BASE_URL}/api/read-inbody`, { method: 'POST', body: form, credentials: 'include' })
    const json = await res.json().catch(() => ({}))
    if (!res.ok || !json.read) return { ok: false, error: failText }
    return { ok: true, read: json.read as InBodyRead }
  } catch {
    return { ok: false, error: failText }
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
  const x = useX()
  const w = x.weight
  const [more, setMore] = useState(false)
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
    setMore(entry.skeletalMuscle != null || entry.bodyFat != null || !!entry.lean || !!entry.fat)
  }

  async function onPhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.72 })
    const asset = !res.canceled ? res.assets?.[0] : undefined
    if (!asset) return
    setPhotoName(asset.fileName ?? 'InBody photo')
    setReading(true)
    setNote(null)
    try {
      const result = await readInBody(asset.uri, w.readFail)
      if (!result.ok) { setNote(result.error); return }
      const read = result.read
      if (read.weight != null) setWeight(showMass(read.weight, read.unit, mass))
      if (read.skeletalMuscle != null) setMuscle(showMass(read.skeletalMuscle, read.unit, muscleUnit))
      if (read.bodyFatPercent != null) setFatPct(String(read.bodyFatPercent))
      setLean(fillSeg(read.lean, read.unit, leanUnit))
      setFat(fillSeg(read.fat, read.unit, fatUnit))
      setFromSheet(true)
      setMore(true)
      setNote(read.unit && read.unit !== mass ? w.filledConverted(read.unit, mass) : w.filled)
    } catch {
      setNote(w.readFail)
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
    <Sheet title={w.title} onClose={onClose}>
      <UnitField label={x.settings.weight} value={weight} onChange={setWeight} options={['kg', 'lb']} unit={mass}
        onUnit={next => { const unit = next as WeightUnit; if (unit === mass) return; setWeight(v => shiftMass(v, mass, unit)); setMass(unit) }} />
      <Dashed onPress={() => void onPhoto()} disabled={reading || done} style={{ marginTop: 12 }}>
        <Camera size={16} color={p.leaf} />
        <T tone="leaf" lines={1}>{reading ? w.reading : photoName ? photoName : w.upload}</T>
      </Dashed>
      {note && <T size="sm" tone="leaf" style={{ marginTop: 12 }}>{note}</T>}
      <TextButton onPress={() => setMore(v => !v)}>{more ? x.meal.hideManual : w.more}</TextButton>
      {more && (
        <>
          <View style={{ gap: 12 }}>
            <UnitField label={w.muscle} value={muscle} onChange={setMuscle} options={['kg', 'lb']} unit={muscleUnit}
              onUnit={next => { const unit = next as WeightUnit; if (unit === muscleUnit) return; setMuscle(v => shiftMass(v, muscleUnit, unit)); setMuscleUnit(unit) }} />
            <Field label={w.bodyFat} value={fatPct} onChange={setFatPct} />
          </View>
          <SegmentFields title={w.segLean} unit={leanUnit} values={lean} onChange={setLean}
            onUnit={unit => { if (unit === leanUnit) return; setLean(seg => shiftSeg(seg, leanUnit, unit)); setLeanUnit(unit) }} />
          <SegmentFields title={w.segFat} unit={fatUnit} values={fat} onChange={setFat}
            onUnit={unit => { if (unit === fatUnit) return; setFat(seg => shiftSeg(seg, fatUnit, unit)); setFatUnit(unit) }} />
        </>
      )}
      {!numbersOk && <T size="sm" tone="leaf" style={{ marginTop: 12 }}>{w.numbersOnly}</T>}
      {done ? <T tone="leaf" style={{ marginTop: 16 }}>{x.common.saved}</T> : (
        <Primary style={{ marginTop: 16 }} disabled={reading || !numbersOk || !(Number(weight) > 0)} onPress={save}>{editingId ? w.saveChanges : w.log}</Primary>
      )}
      {weighIns.length > 0 && (
        <>
          <T size="lg" tone="primary" display style={{ marginTop: 28 }}>{w.history}</T>
          <View style={{ marginTop: 8, gap: 8 }}>
          {weighIns.map(entry => (
            <Press key={entry.id} onPress={() => loadEntry(entry)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: editingId === entry.id ? p.sage : p.surface }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T size="sm" tone="muted">{new Date(entry.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</T>
                <T tone="primary" style={{ marginTop: 4 }}>
                  {entry.weight} {entry.unit}
                  {entry.skeletalMuscle != null ? ` · ${w.muscleShort} ${entry.skeletalMuscle}` : ''}
                  {entry.bodyFat != null ? ` · ${w.fatShort} ${entry.bodyFat}%` : ''}
                </T>
              </View>
              <T size="sm" tone="leaf">{x.common.edit}</T>
            </Press>
          ))}
          </View>
          {editingId && <Press onPress={clearForm} style={{ marginTop: 12 }}><T size="sm" tone="leaf">{w.newEntry}</T></Press>}
        </>
      )}
    </Sheet>
  )
}

function SegmentFields({ title, unit, onUnit, values, onChange }: { title: string; unit: WeightUnit; onUnit: (u: WeightUnit) => void; values: SegForm; onChange: (n: SegForm) => void }) {
  const p = usePalette()
  const x = useX()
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
      <Grid cols={2} gap={3} style={{ marginTop: 8 }}>
        {SEGMENT_PARTS.map(([key]) => (
          <Field key={key} label={x.labels.segment[key]} value={values[key]} onChange={next => onChange({ ...values, [key]: next })} />
        ))}
      </Grid>
    </View>
  )
}

/* ---------------- Body analysis (prototype `AdviceSheet`) ---------------- */

export function AdviceSheet({ onClose }: { onClose: () => void }) {
  const p = usePalette()
  const x = useX()
  const a = x.advice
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
  const [more, setMore] = useState(false)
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
      <Sheet title={a.result} onClose={onClose}>
        <View style={[card, { marginTop: 0 }]}>
          <Row gap={3} style={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <T size="lg" tone="primary" display>{a.energy}</T>
            <Press label={a.explain} onPress={() => setEnergyHelp(open => !open)}
              style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: p.line, alignItems: 'center', justifyContent: 'center' }}>
              <T size="sm">?</T>
            </Press>
          </Row>
          <Grid cols={3} gap={2} style={{ marginTop: 12 }}>
            {[['BMR', String(advice.bmr), a.bmrSub], ['TDEE', String(advice.tdee), a.tdeeSub], [a.help[2][0], `${plan > 0 ? '+' : ''}${plan}`, a.planSub]].map(([k, v, sub]) => (
              <View key={k}>
                <T size="xs" tone="muted">{k}</T>
                <T size="2xl" leading="none" style={{ marginTop: 4 }}>{v}</T>
                <T size="xs" tone="muted" style={{ marginTop: 4 }}>{sub}</T>
              </View>
            ))}
          </Grid>
          {energyHelp && (
            <View style={{ marginTop: 12, gap: 6 }}>
              {a.help.map(([head, text]) => <T key={head} size="sm" leading="relaxed"><T size="sm" tone="primary">{head} · </T>{text}</T>)}
            </View>
          )}
          <T size="sm" tone="leaf" style={{ marginTop: 12 }}>{a.proteinTarget(advice.target.protein)}</T>
        </View>
        <View style={card}>
          {aiBusy && !aiText && (
            <Row gap={3}>
              <ActivityIndicator color={p.leaf} />
              <T size="sm" tone="muted" style={{ flex: 1 }}>{photoUrl ? a.buildingPhoto : a.building}</T>
            </Row>
          )}
          {!!aiText && <AiText text={splitData(aiText).body.trim()} />}
          {aiError && (
            <>
              <T size="sm">{aiError}</T>
              <Outline onPress={() => void runAi()} style={{ marginTop: 12 }}>{x.common.tryAgain}</Outline>
            </>
          )}
        </View>
        {aiError && (
          <>
            <View style={card}>
              <T size="lg" tone="primary" display>{a.bodyForm}</T>
              <T size="sm" leading="relaxed" style={{ marginTop: 8 }}>{advice.form}</T>
            </View>
            <View style={card}>
              <T size="lg" tone="primary" display>{a.nutrition}</T>
              <T size="sm" leading="relaxed" style={{ marginTop: 8 }}>{advice.nutrition}</T>
            </View>
            <View style={card}>
              <T size="lg" tone="primary" display>{a.workout}</T>
              <T size="sm" leading="relaxed" style={{ marginTop: 8 }}>{advice.workout}</T>
            </View>
          </>
        )}
        <Outline onPress={() => setView('form')} style={{ marginTop: 16 }}>{a.editNumbers}</Outline>
      </Sheet>
    )
  }

  return (
    <Sheet title={a.title} onClose={onClose}>
      <View style={{ gap: 16 }}>
        <ChipField label={x.onboarding.sex} options={x.labels.sex} value={sex} onChange={setSex} />
        <Field label={a.age} value={age} onChange={setAge} inputMode="numeric" />
        <UnitField label={x.settings.length} value={height} onChange={setHeight} options={['cm', 'in']} unit={lengthUnit}
          onUnit={next => { const unit = next as LengthUnit; setHeight(v => shiftLength(v, lengthUnit, unit)); setLengthUnit(unit) }} />
        <UnitField label={x.settings.weight} value={weight} onChange={setWeight} options={['kg', 'lb']} unit={weightUnit}
          onUnit={next => { const unit = next as WeightUnit; setWeight(v => shiftMass(v, weightUnit, unit)); setWeightUnit(unit) }} />
      </View>
      <TextButton onPress={() => setMore(v => !v)}>{more ? x.meal.hideManual : x.weight.more}</TextButton>
      {more && (
        <View style={{ gap: 12 }}>
          <UnitField label={x.weight.muscle} value={muscle} onChange={setMuscle} options={['kg', 'lb']} unit={muscleUnit}
            onUnit={next => { const unit = next as WeightUnit; setMuscle(v => shiftMass(v, muscleUnit, unit)); setMuscleUnit(unit) }} />
          <Field label={x.weight.bodyFat} value={fatPct} onChange={setFatPct} />
          <Dashed onPress={() => void onPhoto()}>
            <Camera size={16} color={p.leaf} />
            <T tone="leaf" lines={1}>{photoName ?? a.photo}</T>
          </Dashed>
          {photoUrl && <Image source={{ uri: photoUrl }} style={{ height: 144, width: '100%', borderRadius: 16 }} />}
        </View>
      )}
      <Primary style={{ marginTop: 16 }} disabled={!ready} onPress={analyze}>{a.analyze}</Primary>
      {!ready && age.trim() && height.trim() && weight.trim() ? <T size="sm" tone="muted" style={{ marginTop: 8 }}>{a.ageRule}</T> : null}
    </Sheet>
  )
}
