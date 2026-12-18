import React, { useCallback, useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Card, Chip, Chips, Field, Icon, Muted, Outline, Primary, Row, TextButton, useKit, tap } from '../ui/kit'
import { useSR } from '../lib/i18n/sr'
import { useTranslation } from '../lib/i18n/LanguageContext'
import { LOCALES } from '../lib/i18n/translations'
import { ThemeMode, useTheme } from '../lib/theme/ThemeContext'
import { useAuth } from '../lib/auth/AuthContext'
import { DEFAULT_PROFILE, loadProfile, UserProfile } from '../lib/profile'
import { cmToDisplay, kgToDisplay, useUnits } from '../lib/units'
import { fetchSocial, socialAction } from '../lib/social'
import { fonts } from '../theme'
import type { RootStackParamList } from '../navigation'
import { ScrollView } from 'react-native'

/** Me: profile summary, the name friends see, language, units, appearance and account. */
export default function MeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const sr = useSR()
  const m = sr.me
  const { t, locale, setLocale } = useTranslation()
  const { mode, setMode } = useTheme()
  const { c } = useKit()
  const { user, logout, deleteAccount } = useAuth()
  const [units, setUnits] = useUnits()
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE)
  const [socialName, setSocialName] = useState('')
  const [savedName, setSavedName] = useState('')
  const [savingName, setSavingName] = useState(false)

  useFocusEffect(useCallback(() => {
    loadProfile().then(setProfile)
    fetchSocial().then(f => { setSocialName(f.me.displayName); setSavedName(f.me.displayName) }).catch(() => {})
  }, []))

  const saveName = async () => {
    setSavingName(true)
    try {
      const f = await socialAction({ action: 'profile', displayName: socialName })
      setSocialName(f.me.displayName)
      setSavedName(f.me.displayName)
    } catch {
      Alert.alert(sr.friends.errors.network)
    } finally {
      setSavingName(false)
    }
  }

  const apple = !!user?.apple && !user?.hasPassword
  const confirmDelete = () => {
    const fail = (err: string | null) => { if (err && err !== 'canceled') Alert.alert(m.deleteFailed) }
    if (apple) {
      Alert.alert(m.deleteTitle, `${m.deleteBody}\n\n${m.deleteAppleNext}`, [
        { text: sr.cancel, style: 'cancel' },
        { text: m.delete, style: 'destructive', onPress: async () => fail(await deleteAccount(null)) },
      ])
      return
    }
    Alert.prompt(m.deleteTitle, m.deleteBodyPassword, [
      { text: sr.cancel, style: 'cancel' },
      { text: m.delete, style: 'destructive', onPress: async (pw?: string) => fail(await deleteAccount(pw || '')) },
    ], 'secure-text')
  }

  const height = profile.heightCm ? `${cmToDisplay(Number(profile.heightCm), units.length)} ${units.length}` : '—'
  const weight = profile.weightKg ? `${kgToDisplay(Number(profile.weightKg), units.weight)} ${units.weight}` : '—'
  const gender = { notSpecified: 'genderNotSpecified', male: 'genderMale', female: 'genderFemale', nonBinary: 'genderNonBinary' }[profile.gender]

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <Section title={m.profile} hint={m.profileHint}>
        <Row label={m.name} value={user?.displayName || '—'} />
        <Row label={m.sex} value={t(`body.${gender}`)} />
        <Row label={m.age} value={profile.age || '—'} />
        <Row label={m.height} value={height} />
        <Row label={m.weight} value={weight} />
        <Row label={m.fitness} value={t(`body.fitnessLevels.${profile.fitnessLevel}`)} />
        <Row label={m.goal} value={t(`body.goals.${profile.goal}`)} />
        <Row label={m.days} value={profile.daysPerWeek || '—'} />
        <Row label={m.equipment} value={t(`body.equipment.${profile.equipment}`)} />
        <Primary onPress={() => navigation.navigate('Profile')} height={48} style={{ marginTop: 12 }}>{m.edit}</Primary>
      </Section>

      <Section title={m.socialName} hint={m.socialNameHint}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Field value={socialName} onChange={setSocialName} maxLength={24} autoCapitalize="words" /></View>
          <Primary onPress={saveName} busy={savingName} disabled={!socialName.trim() || socialName.trim() === savedName} style={{ width: 88 }}>{sr.save}</Primary>
        </View>
      </Section>

      <Section title={m.language}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {LOCALES.map(l => {
            const on = l.value === locale
            return (
              <Pressable key={l.value} onPress={() => { tap(); setLocale(l.value) }} accessibilityRole="radio" accessibilityState={{ selected: on }}
                style={{ flexBasis: '48%', flexGrow: 1, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.primary : c.bg }}>
                <Text style={{ color: on ? c.onPrimary : c.fg, fontFamily: fonts.body, fontSize: 14 }}>{l.label}</Text>
              </Pressable>
            )
          })}
        </View>
      </Section>

      <Section title={m.units}>
        <Muted style={{ fontSize: 14 }}>{m.weightUnit}</Muted>
        <Chips>
          {(['lb', 'kg'] as const).map(u => <Chip key={u} on={units.weight === u} onPress={() => setUnits({ ...units, weight: u })}>{u}</Chip>)}
        </Chips>
        <Muted style={{ fontSize: 14, marginTop: 12 }}>{m.lengthUnit}</Muted>
        <Chips>
          {(['in', 'cm'] as const).map(u => <Chip key={u} on={units.length === u} onPress={() => setUnits({ ...units, length: u })}>{u}</Chip>)}
        </Chips>
      </Section>

      <Section title={m.theme}>
        <Chips>
          {(['light', 'dark', 'system'] as ThemeMode[]).map(x => <Chip key={x} on={mode === x} onPress={() => setMode(x)}>{m.themes[x]}</Chip>)}
        </Chips>
      </Section>

      <Section title={m.account} hint={apple ? m.signedInApple : m.signedInAs(user?.username ?? '')}>
        <LinkRow icon="slider.horizontal.3" label={m.coachSettings} onPress={() => navigation.navigate('Settings')} />
        <LinkRow icon="book" label={m.guide} onPress={() => navigation.navigate('Guide')} />
        <LinkRow icon="hand.raised" label={m.privacy} onPress={() => navigation.navigate('Settings')} />
        <Outline onPress={() => { void logout() }} style={{ marginTop: 12 }}>{m.signOut}</Outline>
        <TextButton onPress={confirmDelete} color={c.red}>{m.deleteAccount}</TextButton>
      </Section>
    </ScrollView>
  )
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const { c } = useKit()
  return (
    <Card style={{ marginBottom: 12 }}>
      <Text style={{ color: c.primary, fontFamily: fonts.display, fontSize: 19 }} accessibilityRole="header">{title}</Text>
      {hint ? <Muted style={{ fontSize: 14, marginTop: 2 }}>{hint}</Muted> : null}
      <View style={{ marginTop: 12 }}>{children}</View>
    </Card>
  )
}

function LinkRow({ icon, label, onPress }: { icon: React.ComponentProps<typeof Icon>['name']; label: string; onPress: () => void }) {
  const { c } = useKit()
  return (
    <Pressable onPress={() => { tap(); onPress() }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, opacity: pressed ? 0.5 : 1 })}>
      <Icon name={icon} size={18} color={c.leaf} />
      <Text style={{ flex: 1, color: c.fg, fontFamily: fonts.body, fontSize: 16 }}>{label}</Text>
      <Icon name="chevron.right" size={13} color={c.muted} fallback="›" />
    </Pressable>
  )
}
