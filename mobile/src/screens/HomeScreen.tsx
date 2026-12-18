import React, { useCallback, useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Card, Icon, IconButton, Kicker, Muted, Outline, Page, Primary, Title, useKit, tap } from '../ui/kit'
import { useSR } from '../lib/i18n/sr'
import { useTranslation } from '../lib/i18n/LanguageContext'
import { useAuth } from '../lib/auth/AuthContext'
import { loadWorkoutLog, WorkoutEntry } from '../lib/workoutLog'
import { loadNutritionLog, loadNutritionTarget, LogEntry, NutritionTarget, sumNutrients } from '../lib/nutrition'
import { loadProfile, loadMeasurements, UserProfile, DEFAULT_PROFILE } from '../lib/profile'
import { loadUnits, kgToDisplay, UnitPrefs, DEFAULT_UNITS } from '../lib/units'
import RestTimerModal from '../components/RestTimerModal'
import { openTab } from '../navigation/openTab'
import { timeAgo } from './SocialScreen'
import { fonts } from '../theme'
import type { RootStackParamList } from '../navigation'

const dayKey = (d: Date | string) => {
  const x = typeof d === 'string' ? new Date(d) : d
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

function thisWeek(): Date[] {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay())
  return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
}

/** Mifflin–St Jeor BMR, and TDEE from training days per week. Null until the profile has the numbers. */
export function bodyEnergy(p: UserProfile, weightKg: number | null): { bmr: number; tdee: number } | null {
  const age = Number(p.age), h = Number(p.heightCm), w = weightKg ?? Number(p.weightKg)
  if (!(age > 0 && h > 0 && w > 0)) return null
  const sexAdj = p.gender === 'male' ? 5 : p.gender === 'female' ? -161 : -78
  const bmr = Math.round(10 * w + 6.25 * h - 5 * age + sexAdj)
  const days = Math.min(7, Math.max(0, Number(p.daysPerWeek) || 0))
  return { bmr, tdee: Math.round(bmr * (1.2 + days * 0.075)) }
}

function loadLine(e: WorkoutEntry, unit: UnitPrefs['weight']): string {
  if (e.setDetails?.length) {
    const top = Math.max(...e.setDetails.map(s => s.weightKg))
    return top > 0 ? `${e.setDetails.length} × ${kgToDisplay(top, unit)} ${unit}` : `${e.setDetails.length} sets`
  }
  if (e.sets && e.reps) return e.weightKg ? `${e.sets}×${e.reps} · ${kgToDisplay(e.weightKg, unit)} ${unit}` : `${e.sets}×${e.reps}`
  if (e.durationMin) return `${e.durationMin} min`
  if (e.formScore != null) return `${e.formScore}/10`
  return '—'
}

/** Home: who you are today, the week, your last session and today's nutrition. */
export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const sr = useSR()
  const { t, locale } = useTranslation()
  const { c } = useKit()
  const { user } = useAuth()
  const [workouts, setWorkouts] = useState<WorkoutEntry[]>([])
  const [meals, setMeals] = useState<LogEntry[]>([])
  const [target, setTarget] = useState<NutritionTarget | null>(null)
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE)
  const [weightKg, setWeightKg] = useState<number | null>(null)
  const [units, setUnits] = useState<UnitPrefs>(DEFAULT_UNITS)
  const [timerOpen, setTimerOpen] = useState(false)

  useFocusEffect(useCallback(() => {
    let live = true
    Promise.all([loadWorkoutLog(), loadNutritionLog(), loadNutritionTarget(), loadProfile(), loadMeasurements(), loadUnits()])
      .then(([w, m, tg, p, ms, u]) => {
        if (!live) return
        setWorkouts([...w].sort((a, b) => b.dateISO.localeCompare(a.dateISO)))
        setMeals(m)
        setTarget(tg)
        setProfile(p)
        const latest = ms.filter(m => m.weightKg != null).sort((a, b) => b.dateISO.localeCompare(a.dateISO))[0]
        setWeightKg(latest?.weightKg ?? null)
        setUnits(u)
      })
    return () => { live = false }
  }, []))

  const week = useMemo(thisWeek, [])
  const today = dayKey(new Date())
  const marked = new Set([...workouts.map(w => dayKey(w.dateISO)), ...meals.map(m => dayKey(m.timestamp || m.dateISO))])
  const last = workouts[0] ?? null
  const energy = bodyEnergy(profile, weightKg)
  const todayMeals = meals.filter(m => dayKey(m.timestamp || m.dateISO) === today)
  const eaten = sumNutrients(todayMeals.map(m => m.nutrients ?? {}))
  const name = user?.displayName?.trim() || sr.home.today

  const rows: [string, number, number][] = [
    [sr.home.calories, eaten.calories, target?.calories ?? 0],
    [sr.home.protein, eaten.protein, target?.protein ?? 0],
    [sr.home.carbs, eaten.carbs, target?.carbs ?? 0],
    [sr.home.fat, eaten.fat, target?.fat ?? 0],
  ]

  return (
    <Page actions={<IconButton name="gearshape" label={sr.nav.settings} onPress={() => navigation.navigate('Me')} />}>
      <Kicker>{sr.brand}</Kicker>
      <Title>{name}</Title>
      <Muted style={{ marginTop: 2 }}>{t(`body.goals.${profile.goal}`)}</Muted>

      <Card onPress={() => navigation.navigate('Body')} radius={16} style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
        <Icon name="figure.stand" size={20} color={c.primary} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.primary, fontFamily: fonts.body, fontSize: 16 }}>{sr.home.body}</Text>
          <Muted small>{energy ? sr.home.bodyNumbers(energy.bmr, energy.tdee) : sr.home.bodyHint}</Muted>
        </View>
        <Icon name="chevron.right" size={14} color={c.muted} fallback="›" />
      </Card>

      {/* Week strip */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 22 }}>
        {week.map((d, i) => {
          const key = dayKey(d)
          const on = key === today
          return (
            <Pressable key={key} onPress={() => { tap(); navigation.navigate('Profile', { date: key }) }} style={{ alignItems: 'center', gap: 4 }}
              accessibilityLabel={d.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })}>
              <Muted small>{sr.home.days[i]}</Muted>
              <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.primary : c.surface }}>
                <Text style={{ color: on ? c.onPrimary : c.fg, fontFamily: fonts.body, fontSize: 14 }}>{d.getDate()}</Text>
              </View>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: marked.has(key) ? c.leaf : 'transparent' }} />
            </Pressable>
          )
        })}
      </View>

      {/* Last session */}
      <Card style={{ marginTop: 14 }}>
        <Kicker>{sr.home.last}</Kicker>
        {last ? (
          <>
            <Text style={{ color: c.fg, fontFamily: fonts.display, fontSize: 34, marginTop: 8 }}>{loadLine(last, units.weight)}</Text>
            <Text style={{ color: c.primary, fontFamily: fonts.body, fontSize: 16, marginTop: 6 }}>{last.exercise}</Text>
            <Muted style={{ fontSize: 13, marginTop: 2 }}>
              {new Date(last.dateISO).toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' })} · {timeAgo(last.dateISO, sr.home.ago)}
            </Muted>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              <Primary onPress={() => navigation.navigate('WorkoutLog', { exercise: last.exercise })} height={48} style={{ flexBasis: '48%', flexGrow: 1 }}>{sr.home.continue}</Primary>
              <Outline onPress={() => openTab(navigation, 'Form')} style={{ flexBasis: '48%', flexGrow: 1 }}>{sr.home.form}</Outline>
              <Outline onPress={() => navigation.navigate('WorkoutLog')} style={{ flexBasis: '48%', flexGrow: 1 }}>{sr.home.logTool}</Outline>
              <Outline onPress={() => navigation.navigate('Nutrition')} style={{ flexBasis: '48%', flexGrow: 1 }}>{sr.home.meal}</Outline>
            </View>
          </>
        ) : (
          <>
            <Muted style={{ marginTop: 8 }}>{sr.home.none}</Muted>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Primary onPress={() => navigation.navigate('WorkoutLog')} height={48} style={{ flex: 1 }}>{sr.home.log}</Primary>
              <Outline onPress={() => navigation.navigate('Nutrition')} style={{ flex: 1 }}>{sr.home.meal}</Outline>
            </View>
          </>
        )}
      </Card>

      {/* Today's nutrition */}
      <Card onPress={() => navigation.navigate('Nutrition')} radius={16} style={{ marginTop: 12, paddingVertical: 12, paddingHorizontal: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <Text style={{ color: c.primary, fontFamily: fonts.body, fontSize: 14 }}>{sr.home.nutrition}</Text>
          {!target && <Muted small>{sr.home.setTargets}</Muted>}
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
          {rows.map(([label, have, goal]) => {
            const pct = goal > 0 ? Math.min(100, Math.round((have / goal) * 100)) : 0
            return (
              <View key={label} style={{ flex: 1, minWidth: 0 }}>
                <Muted small>{label}</Muted>
                <View style={{ height: 4, borderRadius: 2, backgroundColor: c.bg, marginTop: 4 }}>
                  <View style={{ height: 4, borderRadius: 2, backgroundColor: c.leaf, width: `${pct}%` }} />
                </View>
                <Text style={{ color: c.fg, fontFamily: fonts.body, fontSize: 11, marginTop: 4 }} numberOfLines={1}>
                  {goal > 0 ? `${Math.round(have)}/${goal}` : Math.round(have)}
                </Text>
              </View>
            )
          })}
        </View>
      </Card>

      <Text style={{ color: c.primary, fontFamily: fonts.display, fontSize: 19, marginTop: 22 }}>{sr.home.tools}</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        <Tool icon="timer" label={sr.home.rest} onPress={() => setTimerOpen(true)} />
        <Tool icon="bubble.left.and.bubble.right" label={sr.home.coach} onPress={() => openTab(navigation, 'Coach')} />
      </View>

      <RestTimerModal visible={timerOpen} onClose={() => setTimerOpen(false)} />
    </Page>
  )
}

function Tool({ icon, label, onPress }: { icon: React.ComponentProps<typeof Icon>['name']; label: string; onPress: () => void }) {
  const { c } = useKit()
  return (
    <Card onPress={onPress} radius={16} style={{ flex: 1, height: 80, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 8 }}>
      <Icon name={icon} size={20} color={c.leaf} />
      <Text style={{ color: c.fg, fontFamily: fonts.body, fontSize: 12 }}>{label}</Text>
    </Card>
  )
}
