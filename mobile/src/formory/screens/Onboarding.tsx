import React, { useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as AppleAuthentication from 'expo-apple-authentication'
import { ageFromBirthday, useFormory, type Goal, type LengthUnit, type Sex, type WeightUnit } from '../formory-store'
import { useX } from '../extra-copy'
import { shiftLength, shiftMass } from '../helpers'
import { useCopy } from '../shared'
import { BirthdayField, ChipField, PrivacyPolicy } from './Me'
import { Chip, Field, H1, Input, Kicker, Press, Primary, Row, T, TextButton, UnitField, usePalette } from '../ui'
import { useAuth } from '../../lib/auth/AuthContext'

/**
 * Onboarding: sign in → disclaimer → a short profile.
 * Signed out, it shows sign-in; once the account is signed in it continues at the disclaimer.
 * Level, training days and equipment start with defaults and can be changed in Settings.
 */
export function Onboarding({ signedIn }: { signedIn: boolean }) {
  const p = usePalette()
  const insets = useSafeAreaInsets()
  const x = useX()
  const finish = useFormory(s => s.finishOnboarding)
  const setUnits = useFormory(s => s.setUnits)
  const { user, signInWithApple, login, register, logout } = useAuth()
  const [step, setStep] = useState(signedIn ? 2 : 1)
  const [useName, setUseName] = useState(Platform.OS !== 'ios')
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [agreed, setAgreed] = useState(false)
  const [healthAgreed, setHealthAgreed] = useState(false)
  const [policy, setPolicy] = useState(false)
  const [name, setName] = useState(user?.displayName && !user.displayName.startsWith('apple_') ? user.displayName : '')
  const [sex, setSex] = useState<Sex>('unspecified')
  const [birthday, setBirthday] = useState('')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [lengthUnit, setLengthUnit] = useState<LengthUnit>('cm')
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg')
  const [goal, setGoal] = useState<Goal>('fat-loss')
  const ageNum = ageFromBirthday(birthday)
  const ageOk = ageNum != null && ageNum >= 13 && ageNum <= 100
  const copy = useCopy()
  const detailsReady = name.trim().length > 0 && ageOk && Number(height) > 0 && Number(weight) > 0

  async function continueSignIn(method: 'apple' | 'username') {
    setAuthError(null)
    setAuthBusy(true)
    const err = method === 'apple'
      ? await signInWithApple()
      : authMode === 'login' ? await login(username, password) : await register(username, password, '')
    setAuthBusy(false)
    if (err && err !== 'canceled') setAuthError(x.onboarding.errors[err] ?? x.onboarding.errors.server)
    // On success the account loads and this screen comes back at the disclaimer step.
  }

  const page = { flexGrow: 1 }
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      {policy && <PrivacyPolicy onClose={() => setPolicy(false)} />}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 32 + insets.top, paddingBottom: 32 + insets.bottom }} keyboardShouldPersistTaps="handled">
          <Kicker>SolidRep</Kicker>

          {step === 1 && (
            <View style={page}>
              <H1 mt={10}>{x.onboarding.signIn}</H1>
              {useName && (
                <View style={{ marginTop: 24, gap: 12 }}>
                  <Row gap={2}>
                    <Chip on={authMode === 'login'} onPress={() => setAuthMode('login')}>{x.onboarding.haveAccount}</Chip>
                    <Chip on={authMode === 'register'} onPress={() => setAuthMode('register')}>{x.onboarding.newAccount}</Chip>
                  </Row>
                  <Input value={username} onChangeText={setUsername} placeholder={x.onboarding.usernamePh} autoCapitalize="none" autoCorrect={false} textContentType="username" />
                  <Input value={password} onChangeText={setPassword} placeholder={x.onboarding.passwordPh} secureTextEntry autoCapitalize="none"
                    textContentType={authMode === 'login' ? 'password' : 'newPassword'} />
                  {authMode === 'register' && <T size="sm" tone="muted">{x.onboarding.registerHint}</T>}
                </View>
              )}
              {authError && <T size="sm" tone="leaf" style={{ marginTop: 12 }}>{authError}</T>}
              <View style={{ marginTop: 'auto', paddingTop: 24, gap: 12 }}>
                {useName ? (
                  <Primary disabled={authBusy || !username.trim() || !password} onPress={() => void continueSignIn('username')}>
                    {authBusy ? <ActivityIndicator color={p.primaryFg} /> : x.common.continue}
                  </Primary>
                ) : (
                  <AppleAuthentication.AppleAuthenticationButton
                    buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                    buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                    cornerRadius={16} style={{ height: 56, width: '100%' }} onPress={() => void continueSignIn('apple')} />
                )}
                {Platform.OS === 'ios' && (
                  <TextButton onPress={() => { setUseName(v => !v); setAuthError(null) }}>{useName ? x.onboarding.apple : x.onboarding.username}</TextButton>
                )}
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={page}>
              <H1 mt={8}>{copy.disclaimer.title}</H1>
              <View style={{ marginTop: 16, gap: 12 }}>
                {copy.disclaimer.lines.map(line => <T key={line} size="sm" leading="relaxed">{line}</T>)}
              </View>
              <Press onPress={() => setPolicy(true)} style={{ marginTop: 16, alignSelf: 'flex-start' }}><T size="sm" tone="leaf">{copy.disclaimer.link}</T></Press>
              <Agree value={agreed} onChange={setAgreed} text={copy.disclaimer.medical} style={{ marginTop: 16 }} />
              <Agree value={healthAgreed} onChange={setHealthAgreed} text={copy.disclaimer.health} style={{ marginTop: 12 }} />
              <View style={{ marginTop: 'auto', paddingTop: 24, gap: 12 }}>
                <Primary disabled={!agreed || !healthAgreed} onPress={() => setStep(3)}>{copy.disclaimer.continue}</Primary>
                <TextButton onPress={() => { if (signedIn) void logout(); else setStep(1) }}>{copy.disclaimer.back}</TextButton>
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={page}>
              <H1 mt={8}>{x.onboarding.details}</H1>
              <View style={{ marginTop: 24, gap: 20 }}>
                <Field label={x.onboarding.nickname} value={name} onChange={setName} inputMode="text" />
                <ChipField label={x.onboarding.goal} options={x.labels.goal} value={goal} onChange={setGoal} />
                <ChipField label={x.onboarding.sex} options={x.labels.sex} value={sex} onChange={setSex} />
                <BirthdayField value={birthday} onChange={setBirthday} />
                <UnitField label={x.onboarding.height} value={height} onChange={setHeight} options={['cm', 'in']} unit={lengthUnit}
                  onUnit={next => { const unit = next as LengthUnit; setHeight(v => shiftLength(v, lengthUnit, unit)); setLengthUnit(unit) }} />
                <UnitField label={x.onboarding.weight} value={weight} onChange={setWeight} options={['kg', 'lb']} unit={weightUnit}
                  onUnit={next => { const unit = next as WeightUnit; setWeight(v => shiftMass(v, weightUnit, unit)); setWeightUnit(unit) }} />
              </View>
              {birthday && !ageOk ? <T size="sm" tone="leaf" style={{ marginTop: 12 }}>{x.onboarding.ageRule}</T> : null}
              <View style={{ marginTop: 24, gap: 12 }}>
                <Primary disabled={!detailsReady} onPress={() => {
                  setUnits({ weight: weightUnit, length: lengthUnit })
                  finish({
                    name: name.trim(), sex, birthday, age: String(ageNum), height: height.trim(), weight: weight.trim(),
                    fitness: 'beginner', goal, daysPerWeek: '3', equipment: 'gym', signIn: user?.apple ? 'apple' : null,
                  })
                }}>{x.onboarding.start}</Primary>
                <TextButton onPress={() => setStep(2)}>{x.common.back}</TextButton>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}

/** `label.flex.items-start.gap-3.rounded-2xl.bg-surface.p-4` with a checkbox. */
function Agree({ value, onChange, text, style }: { value: boolean; onChange: (v: boolean) => void; text: string; style?: object }) {
  const p = usePalette()
  return (
    <Press onPress={() => onChange(!value)} style={[{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderRadius: 16, backgroundColor: p.surface, padding: 16 }, style]}>
      <View style={{ marginTop: 2, width: 22, height: 22, borderRadius: 5, borderWidth: 1.5, borderColor: value ? p.primary : p.muted, backgroundColor: value ? p.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {value && <T size="sm" tone="primaryFg" style={{ lineHeight: 16 }}>✓</T>}
      </View>
      <T style={{ flex: 1 }}>{text}</T>
    </Press>
  )
}

