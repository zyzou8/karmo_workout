import React, { useState } from 'react'
import { Alert, Modal, Pressable, ScrollView, View } from 'react-native'
import { ChevronDown, ChevronLeft, Settings } from 'lucide-react-native'
import {
  EQUIP_LABEL, FITNESS_LABEL, GOAL_LABEL, SEX_LABEL, ageFromBirthday, useFormory,
  type Equipment, type FitnessLevel, type Goal, type LengthUnit, type Sex, type ThemeMode, type WeightUnit,
} from '../formory-store'
import { LOCALES } from '../i18n'
import { MONTHS, birthdayLabel, daysInMonth, shiftLength, shiftMass, splitBirthday } from '../helpers'
import { useCopy } from '../shared'
import { Chip, Field, Grid, H1, Kicker, Layer, Outline, Press, Primary, Row, T, UnitField, alpha, usePalette } from '../ui'
import { useAuth } from '../../lib/auth/AuthContext'

/** Me / settings (prototype `Me`) plus the account controls Apple requires (sign out, delete account). */
export function Me({ onPrivacy }: { onPrivacy: () => void }) {
  const p = usePalette()
  const profile = useFormory(s => s.profile)
  const copy = useCopy()
  const locale = useFormory(s => s.locale)
  const setLocale = useFormory(s => s.setLocale)
  const lived = ageFromBirthday(profile.birthday ?? '')
  const updateProfile = useFormory(s => s.updateProfile)
  const units = useFormory(s => s.units)
  const setUnits = useFormory(s => s.setUnits)
  const theme = useFormory(s => s.theme)
  const setTheme = useFormory(s => s.setTheme)
  const reset = useFormory(s => s.resetDevice)
  const { user, logout, deleteAccount } = useAuth()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(profile.name)
  const [sex, setSex] = useState<Sex>(profile.sex)
  const [birthday, setBirthday] = useState(profile.birthday ?? '')
  const [height, setHeight] = useState(profile.height)
  const [weight, setWeight] = useState(profile.weight)
  const [lengthUnit, setLengthUnit] = useState<LengthUnit>(units.length)
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(units.weight)
  const [fitness, setFitness] = useState<FitnessLevel>(profile.fitness)
  const [goal, setGoal] = useState<Goal>(profile.goal)
  const [days, setDays] = useState(profile.daysPerWeek)
  const [equipment, setEquipment] = useState<Equipment>(profile.equipment)
  const ageNum = ageFromBirthday(birthday)
  const daysNum = Number(days)
  const ready = name.trim().length > 0 && ageNum != null && ageNum >= 13 && ageNum <= 100 && Number(height) > 0 && Number(weight) > 0 &&
    Number.isInteger(daysNum) && daysNum >= 1 && daysNum <= 7

  function startEdit() {
    setName(profile.name); setSex(profile.sex); setBirthday(profile.birthday ?? ''); setHeight(profile.height); setWeight(profile.weight)
    setLengthUnit(units.length); setWeightUnit(units.weight); setFitness(profile.fitness); setGoal(profile.goal); setDays(profile.daysPerWeek)
    setEquipment(profile.equipment); setEditing(true)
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

  const appleOnly = !!user?.apple && !user?.hasPassword
  const confirmDelete = () => {
    const done = (err: string | null) => { if (err && err !== 'canceled') Alert.alert("Couldn't delete the account. Check your password and connection.") }
    const body = 'This permanently deletes your account, profile, logs and social posts. It cannot be undone.'
    if (appleOnly) {
      Alert.alert('Delete your account?', `${body}\n\nNext, confirm with Apple.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async () => done(await deleteAccount(null)) },
      ])
    } else {
      Alert.prompt('Delete your account?', `${body} Enter your password to confirm.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async (pw?: string) => done(await deleteAccount(pw || '')) },
      ], 'secure-text')
    }
  }
  const confirmClear = () => Alert.alert(copy.settings.clear, 'This clears your profile and logs for this account on every device.', [
    { text: 'Cancel', style: 'cancel' },
    { text: copy.settings.clear, style: 'destructive', onPress: reset },
  ])

  const section = { marginTop: 12, borderRadius: 24, backgroundColor: p.surface, padding: 16 }

  return (
    <View>
      <Kicker>Me</Kicker>
      <H1>{copy.settings.title}</H1>
      <View style={[section, { marginTop: 24 }]}>
        <T size="lg" tone="primary" display>{copy.settings.language}</T>
        <T size="sm" tone="muted" style={{ marginTop: 4 }}>{copy.settings.languageHint}</T>
        <Grid cols={2} gap={2} style={{ marginTop: 12 }}>
          {LOCALES.map(item => (
            <Press key={item.id} onPress={() => setLocale(item.id)}
              style={{ height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: locale === item.id ? p.primary : p.bg }}>
              <T size="sm" tone={locale === item.id ? 'primaryFg' : 'fg'}>{item.label}</T>
            </Press>
          ))}
        </Grid>
      </View>
      <View style={section}>
        <Row gap={2}><Settings size={16} color={p.primary} /><T size="lg" tone="primary" display>{copy.settings.units}</T></Row>
        <T size="sm" tone="muted" style={{ marginTop: 4 }}>{copy.settings.unitsHint}</T>
        <T size="sm" style={{ marginTop: 12 }}>{copy.settings.energy}</T>
      </View>
      <View style={section}>
        <T size="lg" tone="primary" display>{copy.settings.theme}</T>
        <Row gap={2} style={{ marginTop: 12 }}>
          {(['light', 'dark', 'system'] as ThemeMode[]).map(mode => (
            <Chip key={mode} on={theme === mode} onPress={() => setTheme(mode)}>{copy.settings[mode]}</Chip>
          ))}
        </Row>
      </View>
      <View style={section}>
        <T size="lg" tone="primary" display>{copy.settings.account}</T>
        <T size="sm" tone="muted" style={{ marginTop: 8 }}>One shared profile. A new weigh-in updates this weight.</T>
        {editing ? (
          <View style={{ marginTop: 16, gap: 16 }}>
            <Field label="Name" value={name} onChange={setName} inputMode="text" />
            <View>
              <T size="sm" tone="muted">Sex</T>
              <Row gap={2} wrap style={{ marginTop: 8 }}>
                {(Object.keys(SEX_LABEL) as Sex[]).map(key => <Chip key={key} on={sex === key} onPress={() => setSex(key)}>{SEX_LABEL[key]}</Chip>)}
              </Row>
            </View>
            <BirthdayField value={birthday} onChange={setBirthday} />
            <UnitField label="Height" value={height} onChange={setHeight} options={['cm', 'in']} unit={lengthUnit}
              onUnit={next => { const unit = next as LengthUnit; setHeight(v => shiftLength(v, lengthUnit, unit)); setLengthUnit(unit) }} />
            <UnitField label="Weight" value={weight} onChange={setWeight} options={['kg', 'lb']} unit={weightUnit}
              onUnit={next => { const unit = next as WeightUnit; setWeight(v => shiftMass(v, weightUnit, unit)); setWeightUnit(unit) }} />
            <View>
              <T size="sm" tone="muted">Fitness level</T>
              <Row gap={2} wrap style={{ marginTop: 8 }}>
                {(Object.keys(FITNESS_LABEL) as FitnessLevel[]).map(key => <Chip key={key} on={fitness === key} onPress={() => setFitness(key)}>{FITNESS_LABEL[key]}</Chip>)}
              </Row>
            </View>
            <View>
              <T size="sm" tone="muted">Primary goal</T>
              <Row gap={2} wrap style={{ marginTop: 8 }}>
                {(Object.keys(GOAL_LABEL) as Goal[]).map(key => <Chip key={key} on={goal === key} onPress={() => setGoal(key)}>{GOAL_LABEL[key]}</Chip>)}
              </Row>
            </View>
            <Field label="Training days per week" value={days} onChange={setDays} inputMode="numeric" />
            <View>
              <T size="sm" tone="muted">Equipment</T>
              <Row gap={2} wrap style={{ marginTop: 8 }}>
                {(Object.keys(EQUIP_LABEL) as Equipment[]).map(key => <Chip key={key} on={equipment === key} onPress={() => setEquipment(key)}>{EQUIP_LABEL[key]}</Chip>)}
              </Row>
            </View>
            <T size="sm" tone="muted">Birthday must make you 13 to 100. Training days are 1 to 7.</T>
            <Primary disabled={!ready} onPress={saveAccount}>Save account</Primary>
            <Press onPress={() => setEditing(false)} style={{ height: 48, alignItems: 'center', justifyContent: 'center' }}><T size="sm" tone="muted">Cancel</T></Press>
          </View>
        ) : (
          <>
            <View style={{ marginTop: 12, gap: 8 }}>
              <ProfileRow label="Sign-in" value={user?.apple ? 'apple' : user?.username ?? '—'} />
              <ProfileRow label="Name" value={profile.name || '—'} />
              <ProfileRow label="Sex" value={SEX_LABEL[profile.sex] ?? '—'} />
              <ProfileRow label="Birthday" value={birthdayLabel(profile.birthday)} />
              <ProfileRow label="Age" value={lived != null ? String(lived) : profile.age || '—'} />
              <ProfileRow label="Height" value={`${profile.height || '—'} ${units.length}`} />
              <ProfileRow label="Weight" value={`${profile.weight || '—'} ${units.weight}`} />
              <ProfileRow label="Fitness" value={FITNESS_LABEL[profile.fitness] ?? '—'} />
              <ProfileRow label="Goal" value={GOAL_LABEL[profile.goal] ?? '—'} />
              <ProfileRow label="Days / week" value={profile.daysPerWeek || '—'} />
              <ProfileRow label="Equipment" value={EQUIP_LABEL[profile.equipment] ?? '—'} />
            </View>
            <Primary height={48} onPress={startEdit} style={{ marginTop: 16 }}>Edit account</Primary>
          </>
        )}
        <Outline onPress={onPrivacy} style={{ marginTop: 16 }}>{copy.settings.privacy}</Outline>
        <Outline onPress={confirmClear} style={{ marginTop: 12 }}>{copy.settings.clear}</Outline>
        <Outline onPress={() => { void logout() }} style={{ marginTop: 12 }}>Sign out</Outline>
        <Press onPress={confirmDelete} style={{ marginTop: 4, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <T size="sm" style={{ color: '#b4413a' }}>Delete account</T>
        </Press>
      </View>
    </View>
  )
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
      <T size="sm" tone="muted">{label}</T>
      <T size="sm" style={{ textAlign: 'right', textTransform: 'capitalize', flexShrink: 1 }}>{value}</T>
    </View>
  )
}

/** Day / month / year pickers (prototype `BirthdayField`, which uses three <select>s). */
export function BirthdayField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const initial = splitBirthday(value)
  const [day, setDay] = useState(initial.day)
  const [month, setMonth] = useState(initial.month)
  const [year, setYear] = useState(initial.year)
  const [open, setOpen] = useState<null | 'day' | 'month' | 'year'>(null)
  const age = ageFromBirthday(value)
  const yearNow = new Date().getFullYear()
  const years = Array.from({ length: 88 }, (_, index) => yearNow - 13 - index)
  const dayCount = daysInMonth(Number(year) || yearNow, Number(month) || 1)

  function choose(nextDay: string, nextMonth: string, nextYear: string) {
    const maxDay = daysInMonth(Number(nextYear) || yearNow, Number(nextMonth) || 1)
    const safeDay = Number(nextDay) > maxDay ? String(maxDay) : nextDay
    setDay(safeDay); setMonth(nextMonth); setYear(nextYear)
    if (!safeDay || !nextMonth || !nextYear) { onChange(''); return }
    onChange(`${nextYear}-${nextMonth.padStart(2, '0')}-${safeDay.padStart(2, '0')}`)
  }

  const lists = {
    day: { title: 'Day', items: Array.from({ length: dayCount }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })), pick: (v: string) => choose(v, month, year) },
    month: { title: 'Month', items: MONTHS.map((m, i) => ({ value: String(i + 1), label: m })), pick: (v: string) => choose(day, v, year) },
    year: { title: 'Year', items: years.map(y => ({ value: String(y), label: String(y) })), pick: (v: string) => choose(day, month, v) },
  }

  return (
    <View>
      <T size="sm" tone="muted">Birthday</T>
      <Grid cols={3} gap={2} style={{ marginTop: 4 }}>
        <SelectBox label={day || 'Day'} onPress={() => setOpen('day')} />
        <SelectBox label={month ? MONTHS[Number(month) - 1] : 'Month'} onPress={() => setOpen('month')} />
        <SelectBox label={year || 'Year'} onPress={() => setOpen('year')} />
      </Grid>
      <T size="sm" tone="muted" style={{ marginTop: 8 }}>{age == null ? 'Age follows this date.' : `Age ${age}`}</T>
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

/** Privacy policy layer (prototype `PrivacyPolicy`). */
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
      <T size="sm" tone="muted" leading="relaxed" style={{ marginTop: 12 }}>{copy.privacy.intro}</T>
      {copy.privacy.sections.map(section => (
        <View key={section.title} style={{ marginTop: 12, borderRadius: 16, backgroundColor: p.surface, padding: 16 }}>
          <T size="lg" tone="primary" display>{section.title}</T>
          {section.body.map(paragraph => <T key={paragraph} size="sm" leading="relaxed" style={{ marginTop: 8 }}>{paragraph}</T>)}
        </View>
      ))}
    </Layer>
  )
}
