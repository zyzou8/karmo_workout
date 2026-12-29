import React, { useMemo } from 'react'
import { View } from 'react-native'
import { ChevronRight, Camera, Salad, Timer } from 'lucide-react-native'
import { dayKey, useFormory } from '../formory-store'
import { LOCALES } from '../i18n'
import { uiCopy } from '../ui-copy'
import { useRestLeft } from '../rest-alert'
import { useX } from '../extra-copy'
import { formatClock, sessionLoad, weekDays } from '../helpers'
import { type Overlay, type Tab } from '../shared'
import { Grid, H1, Press, Primary, T, usePalette } from '../ui'

/**
 * Home: one main action, today's food at a glance, and the week.
 * Body analysis lives on Progress; the coach has its own tab.
 */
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
  const locale = useFormory(s => s.locale)
  const ui = uiCopy(locale)
  const x = useX()
  const html = LOCALES.find(item => item.id === locale)?.html ?? 'en'
  const days = useMemo(() => weekDays(), [])
  const today = dayKey()
  const marked = new Set([...sessions.map(s => dayKey(s.at)), ...meals.map(m => dayKey(m.at))])
  const rest = useRestLeft()
  const restLive = rest.running
  const last = sessions[0] ?? null

  return (
    <View>
      <H1 leading="tight">{profile.name || x.common.today}</H1>

      {(restLive || rest.paused) ? (
        <Press onPress={() => onOpen('timer')}
          style={{ marginTop: 16, height: 48, borderRadius: 16, backgroundColor: p.primary, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Timer size={16} color={p.primaryFg} />
            <T tone="primaryFg">{`${restLive ? ui.rest.running : ui.rest.pausedHome} · ${formatClock(rest.left)}`}</T>
          </View>
          <T tone="primaryFg">{ui.rest.open}</T>
        </Press>
      ) : null}

      <View style={{ marginTop: 20, flexDirection: 'row', gap: 4 }}>
        {days.map(d => {
          const key = dayKey(d.date)
          const on = key === today
          return (
            <View key={key} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <T size="xs" tone="muted">{d.date.toLocaleDateString(html, { weekday: 'narrow' })}</T>
              <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? p.primary : p.surface }}>
                <T size="sm" tone={on ? 'primaryFg' : 'fg'}>{d.date.getDate()}</T>
              </View>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: marked.has(key) ? p.leaf : 'transparent' }} />
            </View>
          )
        })}
      </View>

      <Primary style={{ marginTop: 20 }} height={64} onPress={() => onContinue(last?.exercise ?? null)}>
        {last ? x.home.continueEx(last.exercise) : x.home.start}
      </Primary>
      {last ? (
        <T size="sm" tone="muted" center style={{ marginTop: 8 }}>
          {sessionLoad(last)} · {x.labels.ago(Math.round((Date.now() - new Date(last.at).getTime()) / 60000))}
        </T>
      ) : null}

      <Grid cols={3} gap={2} style={{ marginTop: 12 }}>
        <Tool icon={Camera} label={x.home.form} onPress={() => (last ? onForm(last.exercise) : onOpen('camera'))} />
        <Tool icon={Timer} label={x.home.rest} onPress={() => onOpen('timer')} />
        <Tool icon={Salad} label={x.home.meal} onPress={() => onOpen('meal')} />
      </Grid>

      <TodayFood onSetUp={() => onOpen('advice')} />
    </View>
  )
}

function Tool({ icon: Icon, label, onPress }: { icon: typeof Timer; label: string; onPress: () => void }) {
  const p = usePalette()
  return (
    <Press onPress={onPress} style={{ height: 72, borderRadius: 16, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      <Icon size={20} color={p.leaf} />
      <T size="sm">{label}</T>
    </Press>
  )
}

/** Today's calories and protein against the targets from Body analysis. */
function TodayFood({ onSetUp }: { onSetUp: () => void }) {
  const p = usePalette()
  const x = useX()
  const target = useFormory(s => s.nutritionTarget)
  const meals = useFormory(s => s.meals)
  const today = dayKey()
  const logged = meals.filter(meal => dayKey(meal.at) === today)
  const calories = Math.round(logged.reduce((total, meal) => total + (meal.calories ?? 0), 0))
  const protein = Math.round(logged.reduce((total, meal) => total + (meal.protein ?? 0), 0))

  if (!target?.calories) {
    return (
      <Press onPress={onSetUp} style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, backgroundColor: p.surface, padding: 16 }}>
        <View style={{ flex: 1 }}>
          <T tone="primary">{x.home.setUp}</T>
          <T size="sm" tone="muted" style={{ marginTop: 2 }}>{x.home.setUpHint}</T>
        </View>
        <ChevronRight size={20} color={p.muted} />
      </Press>
    )
  }

  const bar = (have: number, goal: number): `${number}%` => `${Math.min(100, Math.round((have / Math.max(goal, 1)) * 100))}%`
  return (
    <View style={{ marginTop: 16, borderRadius: 20, backgroundColor: p.surface, padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8 }}>
        <T size="4xl" tone="primary" leading="none">{calories.toLocaleString()}</T>
        <T size="sm" tone="muted">{x.home.eaten} · {x.home.ofTarget(target.calories)}</T>
      </View>
      <View style={{ marginTop: 12, height: 8, borderRadius: 4, backgroundColor: p.bg }}>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: p.leaf, width: bar(calories, target.calories) }} />
      </View>
      {target.protein ? (
        <>
          <View style={{ marginTop: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
            <T size="sm">{x.home.protein}</T>
            <T size="sm" tone="muted">{protein} / {target.protein} g</T>
          </View>
          <View style={{ marginTop: 6, height: 8, borderRadius: 4, backgroundColor: p.bg }}>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: p.leaf, width: bar(protein, target.protein) }} />
          </View>
        </>
      ) : null}
    </View>
  )
}
