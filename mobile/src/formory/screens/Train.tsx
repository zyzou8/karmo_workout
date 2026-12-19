import React, { useEffect, useState } from 'react'
import { View } from 'react-native'
import { ChevronLeft, X } from 'lucide-react-native'
import {
  BODY_PARTS, EXERCISE_CATALOG, isCardioExercise, sessionBurn, toLb, useFormory, weightKg,
  type BodyPart, type DistanceUnit, type Feel,
} from '../formory-store'
import { uiCopy } from '../ui-copy'
import { partOf, showMass } from '../helpers'
import { Chip, ExerciseArt, Grid, H1, Input, Kicker, Pills, Press, Primary, Row, Surface, T, usePalette } from '../ui'

/** Workout log (prototype `Train`), shown in the Log sheet. */
export function Train({ focus }: { focus: string | null }) {
  const p = usePalette()
  const units = useFormory(s => s.units)
  const setUnits = useFormory(s => s.setUnits)
  const sessions = useFormory(s => s.sessions)
  const addSession = useFormory(s => s.addSession)
  const setFeel = useFormory(s => s.setFeel)
  const profile = useFormory(s => s.profile)
  const weighIns = useFormory(s => s.weighIns)
  const t = uiCopy(useFormory(s => s.locale)).log
  const [part, setPart] = useState<BodyPart | null>(focus ? partOf(focus) : null)
  const [exercise, setExercise] = useState<string | null>(focus)
  const [rows, setRows] = useState([{ reps: '', weight: '' }])
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>('km')
  const [savedId, setSavedId] = useState<string | null>(null)
  const cardio = part === 'Cardio'
  const history = sessions.filter(s => s.exercise === exercise).slice(0, 4)
  const saved = sessions.find(s => s.id === savedId)

  function personalBest(name: string) {
    const past = sessions.filter(session => session.exercise === name)
    if (!past.length) return null
    if (isCardioExercise(name)) {
      let best = { minutes: -1, distance: -1, unit: 'mi' as DistanceUnit }
      for (const row of past) {
        const minutes = row.sets.reduce((sum, set) => sum + (set.minutes ?? 0), 0)
        const distance = row.sets.reduce((sum, set) => sum + (set.distance ?? 0), 0)
        if (minutes > best.minutes || (minutes === best.minutes && distance > best.distance)) best = { minutes, distance, unit: row.distanceUnit ?? 'mi' }
      }
      if (best.minutes < 0) return null
      return best.distance > 0 ? `${best.minutes} min · ${best.distance} ${best.unit}` : `${best.minutes} min`
    }
    let best = { lb: -1, reps: 0, weight: 0, unit: units.weight }
    for (const row of past) {
      for (const set of row.sets) {
        if (set.minutes != null) continue
        const lb = toLb(set.weight, row.unit)
        if (lb > best.lb || (lb === best.lb && set.reps > best.reps)) best = { lb, reps: set.reps, weight: set.weight, unit: row.unit }
      }
    }
    if (best.lb < 0) return null
    return `${showMass(best.weight, best.unit, units.weight)} ${units.weight} × ${best.reps}`
  }

  function previousFirst(name: string) {
    const last = sessions.find(s => s.exercise === name)
    const set = last?.sets[0]
    if (!last || !set) return { reps: '', weight: '' }
    if (set.minutes != null) return { reps: String(set.minutes), weight: set.distance ? String(set.distance) : '' }
    return { reps: String(set.reps), weight: showMass(set.weight, last.unit, units.weight) }
  }

  function save() {
    if (!exercise) return
    const sets = cardio
      ? rows.map(r => ({ reps: 0, weight: 0, minutes: Number(r.reps), distance: r.weight.trim() === '' ? 0 : Number(r.weight) }))
          .filter(r => r.minutes > 0 && r.distance >= 0 && Number.isFinite(r.minutes) && Number.isFinite(r.distance))
      : rows.map(r => ({ reps: Number(r.reps), weight: Number(r.weight) }))
          .filter(r => r.reps > 0 && r.weight >= 0 && Number.isFinite(r.reps) && Number.isFinite(r.weight))
    if (!sets.length) return
    addSession({ exercise, unit: units.weight, distanceUnit: cardio ? distanceUnit : undefined, sets })
    setSavedId(useFormory.getState().sessions[0]?.id ?? null)
    const kept = rows.find(row => Number(row.reps) > 0)
    setRows([kept ? { reps: kept.reps, weight: kept.weight } : { reps: '', weight: '' }])
  }

  function chooseExercise(name: string) {
    const lastSession = sessions.find(s => s.exercise === name)
    if (lastSession?.distanceUnit) setDistanceUnit(lastSession.distanceUnit)
    const body = partOf(name)
    if (body) setPart(body)
    setExercise(name)
    setRows([previousFirst(name)])
    setSavedId(null)
  }

  useEffect(() => {
    if (!focus) return
    chooseExercise(focus)
    // Open once on the exercise Home asked to continue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus])

  const latestWeigh = weighIns[0]
  const body = latestWeigh ? weightKg(latestWeigh.weight, latestWeigh.unit) : weightKg(Number(profile.weight), units.weight)
  const draftSets = cardio
    ? rows.map(row => ({ reps: 0, weight: 0, minutes: Number(row.reps), distance: row.weight.trim() === '' ? 0 : Number(row.weight) }))
        .filter(row => row.minutes > 0 && Number.isFinite(row.minutes))
    : rows.map(row => ({ reps: Number(row.reps), weight: Number(row.weight) })).filter(row => row.reps > 0 && Number.isFinite(row.reps))
  const burn = exercise ? sessionBurn({ exercise, sets: draftSets, distanceUnit }, body) : 0

  if (!part || !exercise) {
    return (
      <View>
        <Kicker>{t.kicker}</Kicker>
        {!part ? (
          <>
            <H1>{t.body}</H1>
            <T tone="muted" style={{ marginTop: 8 }}>{t.bodyHint}</T>
            <Grid cols={2} gap={2} style={{ marginTop: 20 }}>
              {BODY_PARTS.map(name => (
                <Press key={name} onPress={() => setPart(name)} style={{ height: 64, borderRadius: 16, backgroundColor: p.surface, paddingHorizontal: 16, justifyContent: 'center' }}>
                  <T size="lg" tone="primary">{t.part[name]}</T>
                </Press>
              ))}
            </Grid>
          </>
        ) : (
          <>
            <Press onPress={() => setPart(null)} style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <ChevronLeft size={16} color={p.muted} />
              <T size="sm" tone="muted">{t.parts}</T>
            </Press>
            <H1>{t.part[part]}</H1>
            <T tone="muted" style={{ marginTop: 8 }}>{t.pick}</T>
            <View style={{ marginTop: 20, gap: 8 }}>
              {EXERCISE_CATALOG[part].map(name => (
                <Press key={name} onPress={() => chooseExercise(name)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, backgroundColor: p.surface, padding: 12 }}>
                  <ExerciseArt name={name} />
                  <T size="lg" tone="primary">{name}</T>
                </Press>
              ))}
            </View>
          </>
        )}
      </View>
    )
  }

  return (
    <View>
      <Kicker>{t.kicker}</Kicker>
      <Row gap={3} style={{ marginTop: 12 }}>
        <ExerciseArt name={exercise} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T size="lg" tone="primary" display>{exercise}</T>
          <T size="sm" tone="muted">{t.part[part]}</T>
        </View>
        <Press onPress={() => setExercise(null)} style={{ height: 40, paddingHorizontal: 8, justifyContent: 'center' }}>
          <T size="sm" tone="leaf">{t.change}</T>
        </Press>
      </Row>
      <Surface radius={16} style={{ marginTop: 16, paddingVertical: 12 }}>
        <T size="xs" kicker>{t.best}</T>
        <T size="4xl" leading="none" style={{ marginTop: 4 }}>{personalBest(exercise) ?? t.none}</T>
      </Surface>
      <Surface radius={16} style={{ marginTop: 12, paddingVertical: 12 }}>
        <T size="xs" kicker>{t.burn}</T>
        <T size="4xl" leading="none" style={{ marginTop: 4 }}>{burn > 0 ? burn : '—'}</T>
        <T size="sm" tone="muted" style={{ marginTop: 4 }}>{t.burnNote}</T>
      </Surface>
      <Row style={{ marginTop: 16, justifyContent: 'space-between' }}>
        <T size="sm" tone="muted">{cardio ? t.distance : t.weight}</T>
        <Pills
          options={cardio ? ['km', 'mi'] : ['kg', 'lb']}
          value={cardio ? distanceUnit : units.weight}
          onChange={u => {
            if (cardio) { setDistanceUnit(u as DistanceUnit); return }
            const next = u as 'lb' | 'kg'
            if (next !== units.weight) {
              setRows(rows.map(row => ({
                ...row,
                weight: row.weight.trim() === '' || !Number.isFinite(Number(row.weight)) ? row.weight : showMass(Number(row.weight), units.weight, next),
              })))
              setUnits({ weight: next })
            }
          }}
        />
      </Row>
      {cardio && <T size="sm" tone="muted" style={{ marginTop: 8 }}>{t.timeNote}</T>}
      <Row gap={2} style={{ marginTop: 16, paddingHorizontal: 4 }}>
        <T size="xs" tone="muted" center style={{ width: 32, letterSpacing: 0.3, textTransform: 'uppercase' }}>{t.set}</T>
        <T size="xs" tone="muted" style={{ flex: 1, letterSpacing: 0.3, textTransform: 'uppercase' }}>{cardio ? t.time : t.reps}</T>
        <T size="xs" tone="muted" style={{ flex: 1, letterSpacing: 0.3, textTransform: 'uppercase' }}>{cardio ? t.dist : t.weight}</T>
        <View style={{ width: 40 }} />
      </Row>
      <View style={{ marginTop: 8, gap: 8 }}>
        {rows.map((row, i) => (
          <Row key={i} gap={2}>
            <T size="sm" tone="leaf" center style={{ width: 32 }}>{i + 1}</T>
            <Input keyboardType="decimal-pad" value={row.reps} placeholder={cardio ? 'min' : '0'}
              onChangeText={v => setRows(rows.map((r, idx) => (idx === i ? { ...r, reps: v } : r)))} style={{ flex: 1, minWidth: 0, fontSize: 18 }} />
            <Input keyboardType="decimal-pad" value={row.weight} placeholder={cardio ? distanceUnit : '0'}
              onChangeText={v => setRows(rows.map((r, idx) => (idx === i ? { ...r, weight: v } : r)))} style={{ flex: 1, minWidth: 0, fontSize: 18 }} />
            {rows.length > 1 ? (
              <Press label={`Remove set ${i + 1}`} onPress={() => setRows(rows.filter((_, idx) => idx !== i))}
                style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
                <X size={16} color={p.muted} />
              </Press>
            ) : <View style={{ width: 40, height: 40 }} />}
          </Row>
        ))}
      </View>
      <Press onPress={() => setRows([...rows, { reps: rows[0]?.reps ?? '', weight: rows[0]?.weight ?? '' }])}
        style={{ marginTop: 12, height: 48, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: p.leaf, alignItems: 'center', justifyContent: 'center' }}>
        <T tone="leaf">{t.addSet}</T>
      </Press>
      <Primary style={{ marginTop: 16 }} onPress={save}>{t.save}</Primary>
      {savedId && (
        <Surface radius={16} style={{ marginTop: 16 }}>
          <T size="sm" tone="muted">{t.feel}</T>
          <Row gap={2} style={{ marginTop: 12 }}>
            {(['strong', 'steady', 'hard'] as Feel[]).map(feel => (
              <Chip key={feel} on={saved?.feel === feel} onPress={() => setFeel(savedId, feel)}>{t[feel]}</Chip>
            ))}
          </Row>
        </Surface>
      )}
      <T size="lg" tone="primary" display style={{ marginTop: 32 }}>{t.history}</T>
      {history.length === 0 ? (
        <T tone="muted" style={{ marginTop: 8 }}>{t.empty}</T>
      ) : (
        <View style={{ marginTop: 12, gap: 8 }}>
          {history.map(s => (
            <Surface key={s.id} radius={16} style={{ paddingVertical: 12 }}>
              <T size="sm" tone="muted">{new Date(s.at).toLocaleDateString()}</T>
              <T style={{ marginTop: 4 }}>
                {s.sets.map(set => (set.minutes != null ? `${set.minutes} min · ${set.distance ?? 0} ${s.distanceUnit ?? 'mi'}` : `${set.reps}×${set.weight}`)).join('  ·  ')}{' '}
                {isCardioExercise(s.exercise) ? '' : s.unit}
              </T>
              {s.feel && <T size="sm" tone="leaf" style={{ marginTop: 4 }}>{t.felt} {t[s.feel]}</T>}
            </Surface>
          ))}
        </View>
      )}
    </View>
  )
}
