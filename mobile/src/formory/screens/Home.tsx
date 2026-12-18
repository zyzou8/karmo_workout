import React, { useMemo } from 'react'
import { View } from 'react-native'
import { MessageCircle, ScanLine, Timer } from 'lucide-react-native'
import { GOAL_LABEL, dayKey, sessionBurn, useFormory, weightKg } from '../formory-store'
import { uiCopy } from '../ui-copy'
import { ago, sessionLoad, weekDays } from '../helpers'
import { useCopy, type Overlay, type Tab } from '../shared'
import { Grid, Kicker, H1, Outline, Press, Primary, Surface, T, usePalette } from '../ui'

/** Home (prototype `Home`). */
export function Home({ onOpen, onContinue, onForm }: {
  onOpen: (next: Overlay | Tab) => void
  onContinue: (exercise: string | null) => void
  onForm: (exercise: string) => void
}) {
  const p = usePalette()
  const profile = useFormory(s => s.profile)
  const sessions = useFormory(s => s.sessions)
  const meals = useFormory(s => s.meals)
  const restEndsAt = useFormory(s => s.restEndsAt)
  const restPaused = useFormory(s => s.restPaused)
  const days = useMemo(() => weekDays(), [])
  const today = dayKey()
  const marked = new Set([...sessions.map(s => dayKey(s.at)), ...meals.map(m => dayKey(m.at))])
  const restLive = restEndsAt != null && restEndsAt > Date.now()
  const last = sessions[0] ?? null
  const target = useFormory(s => s.nutritionTarget)
  const copy = useCopy()
  const ui = uiCopy(useFormory(s => s.locale))

  return (
    <View>
      <Kicker>SolidRep</Kicker>
      <H1 leading="tight">{profile.name || 'Today'}</H1>
      <T tone="muted" style={{ marginTop: 4 }}>{GOAL_LABEL[profile.goal] ?? 'One profile. Phone first.'}</T>

      <Press onPress={() => onOpen('advice')}
        style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, backgroundColor: p.surface, paddingHorizontal: 16, paddingVertical: 12 }}>
        <ScanLine size={20} color={p.primary} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T tone="primary">{copy.home.body}</T>
          <T size="xs" tone="muted">{target?.bmr && target.tdee ? ui.chrome.bodyNumbers(target.bmr, target.tdee) : copy.home.bodyHint}</T>
        </View>
      </Press>

      {(restLive || restPaused) ? (
        <Press onPress={() => onOpen('timer')}
          style={{ marginTop: 16, height: 48, borderRadius: 16, backgroundColor: p.primary, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Timer size={16} color={p.primaryFg} />
            <T tone="primaryFg">{restLive ? ui.rest.running : ui.rest.pausedHome}</T>
          </View>
          <T tone="primaryFg">{ui.rest.open}</T>
        </Press>
      ) : null}

      <View style={{ marginTop: 24, flexDirection: 'row', gap: 4 }}>
        {days.map(d => {
          const key = dayKey(d.date)
          const on = key === today
          return (
            <View key={key} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <T size="xs" tone="muted">{d.label}</T>
              <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? p.primary : p.surface }}>
                <T size="sm" tone={on ? 'primaryFg' : 'fg'}>{d.date.getDate()}</T>
              </View>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: marked.has(key) ? p.leaf : 'transparent' }} />
            </View>
          )
        })}
      </View>

      <Surface style={{ marginTop: 16 }}>
        <Kicker>{copy.home.last}</Kicker>
        {last ? (
          <>
            <T size="4xl" leading="none" style={{ marginTop: 8 }}>{sessionLoad(last)}</T>
            <T tone="primary" style={{ marginTop: 8 }}>{last.exercise}</T>
            <T size="sm" tone="muted" style={{ marginTop: 4 }}>
              {new Date(last.at).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · {ago(last.at)}
            </T>
            <Grid cols={2} gap={2} style={{ marginTop: 16 }}>
              <Primary height={48} onPress={() => onContinue(last.exercise)}>{copy.home.continue}</Primary>
              <Outline onPress={() => onForm(last.exercise)}>{copy.home.form}</Outline>
              <Outline onPress={() => onOpen('log')}>{copy.home.logTool}</Outline>
              <Outline onPress={() => onOpen('meal')}>{copy.home.meal}</Outline>
            </Grid>
          </>
        ) : (
          <>
            <T tone="muted" style={{ marginTop: 8 }}>{copy.home.none}</T>
            <Grid cols={2} gap={2} style={{ marginTop: 12 }}>
              <Primary height={48} onPress={() => onContinue(null)}>{copy.home.log}</Primary>
              <Outline onPress={() => onOpen('meal')}>{copy.home.meal}</Outline>
            </Grid>
          </>
        )}
      </Surface>

      <NutritionToday />

      <T size="lg" tone="primary" display style={{ marginTop: 20 }}>{copy.home.tools}</T>
      <Grid cols={2} gap={2} style={{ marginTop: 12 }}>
        <Tool icon={Timer} label={copy.home.rest} onPress={() => onOpen('timer')} />
        <Tool icon={MessageCircle} label={copy.home.coach} onPress={() => onOpen('ask')} />
      </Grid>
    </View>
  )
}

/** `h-20 rounded-2xl bg-surface` with a leaf icon and xs label. */
function Tool({ icon: Icon, label, onPress }: { icon: typeof Timer; label: string; onPress: () => void }) {
  const p = usePalette()
  return (
    <Press onPress={onPress} style={{ height: 80, borderRadius: 16, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <Icon size={20} color={p.leaf} />
      <T size="xs">{label}</T>
    </Press>
  )
}

/** Today's nutrition strip (prototype `NutritionToday`). */
function NutritionToday() {
  const p = usePalette()
  const target = useFormory(s => s.nutritionTarget)
  const meals = useFormory(s => s.meals)
  const sessions = useFormory(s => s.sessions)
  const profile = useFormory(s => s.profile)
  const units = useFormory(s => s.units)
  const weighIns = useFormory(s => s.weighIns)
  const today = dayKey()
  const logged = meals.filter(meal => dayKey(meal.at) === today)
  const sum = (key: 'protein' | 'calories' | 'carbs' | 'fat') => logged.reduce((total, meal) => total + (meal[key] ?? 0), 0)
  const latest = weighIns[0]
  const body = latest ? weightKg(latest.weight, latest.unit) : weightKg(Number(profile.weight), units.weight)
  const workout = sessions.filter(session => dayKey(session.at) === today).reduce((total, session) => total + sessionBurn(session, body), 0)
  const living = target?.bmr ? Math.round(target.bmr * 1.2) : 0
  const eaten = Math.round(sum('calories'))
  const copy = useCopy()
  const chrome = uiCopy(useFormory(s => s.locale)).chrome
  const used = living + workout
  const rows = [
    [copy.insight.calories, sum('calories'), target?.calories ?? 0],
    [copy.insight.protein, sum('protein'), target?.protein ?? 0],
    [copy.insight.carbs, sum('carbs'), target?.carbs ?? 0],
    [copy.insight.fat, sum('fat'), target?.fat ?? 0],
  ] as const

  return (
    <View style={{ marginTop: 12, borderRadius: 16, backgroundColor: p.surface, paddingHorizontal: 12, paddingVertical: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <T size="sm" tone="primary" display>{copy.home.nutrition}</T>
        {!target && <T size="11" tone="muted" lines={1} style={{ flexShrink: 1 }}>{copy.home.setTargets}</T>}
      </View>
      {living > 0 && <T size="11" tone="muted" style={{ marginTop: 4 }}>{eaten.toLocaleString()} {chrome.eaten} · {used.toLocaleString()} {chrome.used}</T>}
      <View style={{ marginTop: 8, flexDirection: 'row', gap: 8 }}>
        {rows.map(([label, have, goal]) => {
          const width = goal > 0 ? Math.min(100, Math.round((have / goal) * 100)) : 0
          return (
            <View key={label} style={{ flex: 1, minWidth: 0 }}>
              <T size="11" tone="muted">{label}</T>
              <View style={{ marginTop: 4, height: 4, borderRadius: 2, backgroundColor: p.bg }}>
                <View style={{ height: 4, borderRadius: 2, backgroundColor: p.leaf, width: `${width}%` }} />
              </View>
              <T size="11" lines={1} style={{ marginTop: 4 }}>{goal > 0 ? `${Math.round(have)}/${goal}` : Math.round(have)}</T>
            </View>
          )
        })}
      </View>
    </View>
  )
}
