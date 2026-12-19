import React, { ReactNode, useState } from 'react'
import { Alert, Modal, Pressable, ScrollView, View } from 'react-native'
import { ChevronDown, ChevronLeft } from 'lucide-react-native'
import {
  ageFromBirthday, useFormory,
  type Equipment, type FitnessLevel, type Goal, type LengthUnit, type Sex, type ThemeMode, type WeightUnit,
} from '../formory-store'
import { LOCALES } from '../i18n'
import { coachCopy } from '../coach'
import { useX } from '../extra-copy'
import { daysInMonth, shiftLength, shiftMass, splitBirthday } from '../helpers'
import { useCopy } from '../shared'
import { Chip, Field, Grid, H1, Layer, Outline, Pills, Press, Primary, Row, T, UnitField, alpha, usePalette } from '../ui'
import { useAuth } from '../../lib/auth/AuthContext'

/** Settings, plus the account controls Apple requires (sign out, delete account). */
export function Me({ onPrivacy }: { onPrivacy: () => void }) {
  const p = usePalette()
  const profile = useFormory(s => s.profile)
  const copy = useCopy()
  const x = useX()
  const locale = useFormory(s => s.locale)
  const setLocale = useFormory(s => s.setLocale)
  const lived = ageFromBirthday(profile.birthday ?? '')
  const updateProfile = useFormory(s => s.updateProfile)
  const units = useFormory(s => s.units)
  const setUnits = useFormory(s => s.setUnits)
  const theme = useFormory(s => s.theme)
  const setTheme = useFormory(s => s.setTheme)
  const persona = useFormory(s => s.persona)
  const setPersona = useFormory(s => s.setPersona)
  const reset = useFormory(s => s.resetDevice)
  const coach = coachCopy(locale)
  const tone = persona <= 33 ? 'direct' : persona >= 66 ? 'gentle' : 'even'
  const { user, logout, deleteAccount } = useAuth()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(profile.name)
  const [sex, setSex] = useState<Sex>(profile.sex)
  const [birthday, setBirthday] = useState(profile.birthday ?? '')
  const [height, setHeight] = useState(profile.height)
  const [weight, setWeight] = useState(profile.weight)
  const [fitness, setFitness] = useState<FitnessLevel>(profile.fitness)
  const [goal, setGoal] = useState<Goal>(profile.goal)
  const [days, setDays] = useState(profile.daysPerWeek)
  const [equipment, setEquipment] = useState<Equipment>(profile.equipment)
  const [lengthUnit, setLengthUnit] = useState<LengthUnit>(units.length)
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(units.weight)
  const ageNum = ageFromBirthday(birthday)
  const daysNum = Number(days)
  const ageOk = ageNum != null && ageNum >= 13 && ageNum <= 100
  const daysOk = Number.isInteger(daysNum) && daysNum >= 1 && daysNum <= 7
  const ready = name.trim().length > 0 && ageOk && Number(height) > 0 && Number(weight) > 0 && daysOk

  function startEdit() {
    setName(profile.name); setSex(profile.sex); setBirthday(profile.birthday ?? ''); setHeight(profile.height); setWeight(profile.weight)
    setFitness(profile.fitness); setGoal(profile.goal); setDays(profile.daysPerWeek); setEquipment(profile.equipment)
    setLengthUnit(units.length); setWeightUnit(units.weight); setEditing(true)
  }
  function saveAccount() {
    if (!ready) return
    updateProfile({
      name: name.trim(), sex, birthday, age: String(ageNum), height: height.trim(), weight: String(Math.round(Number(weight) * 10) / 10),
      fitness, goal, daysPerWeek: String(daysNum), equipment,
    })
    setUnits({ length: lengthUnit, weight: weightUnit })
    setEditing(false)
  }
  // Switching units converts the saved height and weight so the numbers stay true.
  function switchWeight(next: WeightUnit) {
    if (next === units.weight) return
    updateProfile({ weight: shiftMass(profile.weight, units.weight, next) })
    setUnits({ weight: next })
  }
  function switchLength(next: LengthUnit) {
    if (next === units.length) return
    updateProfile({ height: shiftLength(profile.height, units.length, next) })
    setUnits({ length: next })
  }

  const appleOnly = !!user?.apple && !user?.hasPassword
  const confirmDelete = () => {
    const done = (err: string | null) => { if (err && err !== 'canceled') Alert.alert(x.settings.deleteFailed) }
    if (appleOnly) {
      Alert.alert(x.settings.deleteTitle, `${x.settings.deleteBody}\n\n${x.settings.deleteApple}`, [
        { text: x.common.cancel, style: 'cancel' },
        { text: x.common.delete, style: 'destructive', onPress: async () => done(await deleteAccount(null)) },
      ])
    } else {
      Alert.prompt(x.settings.deleteTitle, `${x.settings.deleteBody} ${x.settings.deletePassword}`, [
        { text: x.common.cancel, style: 'cancel' },
        { text: x.common.delete, style: 'destructive', onPress: async (pw?: string) => done(await deleteAccount(pw || '')) },
      ], 'secure-text')
    }
  }
  const confirmClear = () => Alert.alert(copy.settings.clear, x.settings.clearBody, [
    { text: x.common.cancel, style: 'cancel' },
    { text: copy.settings.clear, style: 'destructive', onPress: reset },
  ])

  return (
    <View>
      <H1>{copy.settings.title}</H1>

      <Section title={copy.settings.language} first>
        <Grid cols={3} gap={2}>
          {LOCALES.map(item => (
            <Press key={item.id} onPress={() => setLocale(item.id)}
              style={{ height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: locale === item.id ? p.primary : p.bg }}>
              <T size="sm" tone={locale === item.id ? 'primaryFg' : 'fg'}>{item.label}</T>
            </Press>
          ))}
        </Grid>
      </Section>

      <Section title={x.settings.units}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T>{x.settings.weight}</T>
          <Pills options={['kg', 'lb']} value={units.weight} onChange={u => switchWeight(u as WeightUnit)} />
        </Row>
        <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
          <T>{x.settings.length}</T>
          <Pills options={['cm', 'in']} value={units.length} onChange={u => switchLength(u as LengthUnit)} />
        </Row>
      </Section>

      <Section title={copy.settings.theme}>
        <Row gap={2} wrap>
          {(['light', 'dark', 'system'] as ThemeMode[]).map(mode => (
            <Chip key={mode} on={theme === mode} onPress={() => setTheme(mode)}>{copy.settings[mode]}</Chip>
          ))}
        </Row>
      </Section>

      <Section title={x.settings.coachTone}>
        <Row gap={2} wrap>
          {([['direct', 16], ['even', 50], ['gentle', 84]] as const).map(([key, value]) => (
            <Chip key={key} on={tone === key} onPress={() => setPersona(value)}>{coach[key]}</Chip>
          ))}
        </Row>
      </Section>

      <Section title={copy.settings.account}>
        {editing ? (
          <View style={{ gap: 16 }}>
            <Field label={x.settings.name} value={name} onChange={setName} inputMode="text" />
            <ChipField label={x.settings.goal} options={x.labels.goal} value={goal} onChange={setGoal} />
            <ChipField label={x.onboarding.sex} options={x.labels.sex} value={sex} onChange={setSex} />
            <BirthdayField value={birthday} onChange={setBirthday} />
            <UnitField label={x.settings.length} value={height} onChange={setHeight} options={['cm', 'in']} unit={lengthUnit}
              onUnit={next => { const unit = next as LengthUnit; setHeight(v => shiftLength(v, lengthUnit, unit)); setLengthUnit(unit) }} />
            <UnitField label={x.settings.weight} value={weight} onChange={setWeight} options={['kg', 'lb']} unit={weightUnit}
              onUnit={next => { const unit = next as WeightUnit; setWeight(v => shiftMass(v, weightUnit, unit)); setWeightUnit(unit) }} />
            <ChipField label={x.settings.fitness} options={x.labels.fitness} value={fitness} onChange={setFitness} />
            <Field label={x.settings.days} value={days} onChange={setDays} inputMode="numeric" />
            <ChipField label={x.settings.equipment} options={x.labels.equipment} value={equipment} onChange={setEquipment} />
            {!ageOk && birthday ? <T size="sm" tone="leaf">{x.onboarding.ageRule}</T> : null}
            {!daysOk && days ? <T size="sm" tone="leaf">{x.settings.daysRule}</T> : null}
            <Primary disabled={!ready} onPress={saveAccount}>{x.settings.save}</Primary>
            <Press onPress={() => setEditing(false)} style={{ height: 44, alignItems: 'center', justifyContent: 'center' }}><T size="sm" tone="muted">{x.common.cancel}</T></Press>
          </View>
        ) : (
          <>
            <View style={{ gap: 10 }}>
              <ProfileRow label={x.settings.name} value={profile.name || '—'} />
              <ProfileRow label={x.settings.goal} value={x.labels.goal[profile.goal] ?? '—'} />
              <ProfileRow label={x.settings.age} value={lived != null ? String(lived) : profile.age || '—'} />
              <ProfileRow label={x.settings.length} value={profile.height ? `${profile.height} ${units.length}` : '—'} />
              <ProfileRow label={x.settings.weight} value={profile.weight ? `${profile.weight} ${units.weight}` : '—'} />
              <ProfileRow label={x.settings.fitness} value={x.labels.fitness[profile.fitness] ?? '—'} />
              <ProfileRow label={x.settings.days} value={profile.daysPerWeek || '—'} />
              <ProfileRow label={x.settings.equipment} value={x.labels.equipment[profile.equipment] ?? '—'} />
              <ProfileRow label={x.settings.signIn} value={user?.apple ? 'Apple' : user?.username ?? '—'} />
            </View>
            <Outline onPress={startEdit} style={{ marginTop: 16 }}>{x.settings.edit}</Outline>
          </>
        )}
      </Section>

      <View style={{ marginTop: 24, gap: 12 }}>
        <Outline onPress={onPrivacy}>{copy.settings.privacy}</Outline>
        <Outline onPress={confirmClear}>{copy.settings.clear}</Outline>
        <Outline onPress={() => { void logout() }}>{x.settings.signOut}</Outline>
        <Press onPress={confirmDelete} style={{ height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <T size="sm" style={{ color: '#b4413a' }}>{x.settings.deleteAccount}</T>
        </Press>
      </View>
    </View>
  )
}

function Section({ title, children, first }: { title: string; children: ReactNode; first?: boolean }) {
  const p = usePalette()
  return (
    <View style={{ marginTop: first ? 20 : 12, borderRadius: 20, backgroundColor: p.surface, padding: 16 }}>
      <T size="sm" tone="muted" style={{ marginBottom: 12 }}>{title}</T>
      {children}
    </View>
  )
}

/** A label over a row of chips, one per option. */
export function ChipField<K extends string>({ label, options, value, onChange }: { label: string; options: Record<K, string>; value: K; onChange: (v: K) => void }) {
  return (
    <View>
      <T size="sm" tone="muted">{label}</T>
      <Row gap={2} wrap style={{ marginTop: 8 }}>
        {(Object.keys(options) as K[]).map(key => <Chip key={key} on={value === key} onPress={() => onChange(key)}>{options[key]}</Chip>)}
      </Row>
    </View>
  )
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
      <T size="sm" tone="muted">{label}</T>
      <T size="sm" style={{ textAlign: 'right', flexShrink: 1 }}>{value}</T>
    </View>
  )
}

/** Day / month / year pickers. */
export function BirthdayField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const x = useX()
  const initial = splitBirthday(value)
  const [day, setDay] = useState(initial.day)
  const [month, setMonth] = useState(initial.month)
  const [year, setYear] = useState(initial.year)
  const [open, setOpen] = useState<null | 'day' | 'month' | 'year'>(null)
  const age = ageFromBirthday(value)
  const yearNow = new Date().getFullYear()
  const years = Array.from({ length: 88 }, (_, index) => yearNow - 13 - index)
  const dayCount = daysInMonth(Number(year) || yearNow, Number(month) || 1)
  const months = x.labels.months

  function choose(nextDay: string, nextMonth: string, nextYear: string) {
    const maxDay = daysInMonth(Number(nextYear) || yearNow, Number(nextMonth) || 1)
    const safeDay = Number(nextDay) > maxDay ? String(maxDay) : nextDay
    setDay(safeDay); setMonth(nextMonth); setYear(nextYear)
    if (!safeDay || !nextMonth || !nextYear) { onChange(''); return }
    onChange(`${nextYear}-${nextMonth.padStart(2, '0')}-${safeDay.padStart(2, '0')}`)
  }

  const lists = {
    day: { title: x.birthday.day, items: Array.from({ length: dayCount }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })), pick: (v: string) => choose(v, month, year) },
    month: { title: x.birthday.month, items: months.map((m, i) => ({ value: String(i + 1), label: m })), pick: (v: string) => choose(day, v, year) },
    year: { title: x.birthday.year, items: years.map(y => ({ value: String(y), label: String(y) })), pick: (v: string) => choose(day, month, v) },
  }

  return (
    <View>
      <Row style={{ justifyContent: 'space-between' }}>
        <T size="sm" tone="muted">{x.birthday.title}</T>
        {age != null ? <T size="sm" tone="muted">{x.birthday.age(age)}</T> : null}
      </Row>
      <Grid cols={3} gap={2} style={{ marginTop: 4 }}>
        <SelectBox label={year || x.birthday.year} onPress={() => setOpen('year')} />
        <SelectBox label={month ? months[Number(month) - 1] : x.birthday.month} onPress={() => setOpen('month')} />
        <SelectBox label={day || x.birthday.day} onPress={() => setOpen('day')} />
      </Grid>
      {open && <PickList title={lists[open].title} items={lists[open].items} onPick={v => { lists[open].pick(v); setOpen(null) }} onClose={() => setOpen(null)} />}
    </View>
  )
}

function SelectBox({ label, onPress }: { label: string; onPress: () => void }) {
  const p = usePalette()
  return (
    <Press onPress={onPress} style={{ height: 56, borderRadius: 16, borderWidth: 1, borderColor: p.line, backgroundColor: p.surface, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <T>{label}</T>
      <ChevronDown size={16} color={p.muted} />
    </Press>
  )
}

function PickList({ title, items, onPick, onClose }: { title: string; items: { value: string; label: string }[]; onPick: (v: string) => void; onClose: () => void }) {
  const p = usePalette()
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: alpha('#2d3621', 0.4) }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View style={{ maxHeight: '60%', backgroundColor: p.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 16, paddingBottom: 32 }}>
          <T size="2xl" tone="primary" display style={{ paddingHorizontal: 20 }}>{title}</T>
          <ScrollView style={{ marginTop: 8 }}>
            {items.map(item => (
              <Press key={item.value} onPress={() => onPick(item.value)} style={{ paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: p.line }}>
                <T>{item.label}</T>
              </Press>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

/** Privacy policy layer. */
export function PrivacyPolicy({ onClose }: { onClose: () => void }) {
  const p = usePalette()
  const copy = useCopy()
  return (
    <Layer scroll>
      <Press onPress={onClose} style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <ChevronLeft size={20} color={p.muted} />
        <T size="sm" tone="muted">{copy.privacy.back}</T>
      </Press>
      <H1>{copy.privacy.title}</H1>
      {copy.privacy.sections.map(section => (
        <View key={section.title} style={{ marginTop: 12, borderRadius: 16, backgroundColor: p.surface, padding: 16 }}>
          <T size="lg" tone="primary" display>{section.title}</T>
          {section.body.map(paragraph => <T key={paragraph} size="sm" leading="relaxed" style={{ marginTop: 8 }}>{paragraph}</T>)}
        </View>
      ))}
    </Layer>
  )
}
