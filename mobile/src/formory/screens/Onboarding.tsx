import React, { useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as AppleAuthentication from 'expo-apple-authentication'
import {
  EQUIP_LABEL, FITNESS_LABEL, GOAL_LABEL, SEX_LABEL, ageFromBirthday, useFormory,
  type Equipment, type FitnessLevel, type Goal, type LengthUnit, type Sex, type WeightUnit,
} from '../formory-store'
import { shiftLength, shiftMass } from '../helpers'
import { useCopy } from '../shared'
import { BirthdayField, PrivacyPolicy } from './Me'
import { Chip, Choice, Field, H1, Input, Kicker, Press, Primary, Row, T, TextButton, UnitField, usePalette } from '../ui'
import { useAuth } from '../../lib/auth/AuthContext'

const AUTH_ERRORS: Record<string, string> = {
  invalidCredentials: 'That username and password do not match.',
  usernameTaken: 'That username is taken.',
  invalidUsername: 'Use 3–32 letters, numbers, dots, dashes or underscores.',
  weakPassword: 'Use at least 8 characters.',
  appleFailed: 'Sign in with Apple did not work. Try again, or use a username.',
  network: 'Could not reach the server. Check your connection.',
  server: 'Something went wrong. Try again.',
}

/**
 * Onboarding (prototype `Onboarding`): intro → sign in → disclaimer → details.
 * Signed out, it shows the first two steps; once the account is signed in it continues at the disclaimer.
 */
export function Onboarding({ signedIn }: { signedIn: boolean }) {
  const p = usePalette()
  const insets = useSafeAreaInsets()
  const finish = useFormory(s => s.finishOnboarding)
  const setUnits = useFormory(s => s.setUnits)
  const { user, signInWithApple, login, register, logout } = useAuth()
  const [step, setStep] = useState(signedIn ? 2 : 0)
  const [signIn, setSignIn] = useState<'apple' | 'username' | null>(null)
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
  const [fitness, setFitness] = useState<FitnessLevel>('beginner')
  const [lengthUnit, setLengthUnit] = useState<LengthUnit>('in')
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('lb')
  const [goal, setGoal] = useState<Goal>('fat-loss')
  const [daysPerWeek, setDaysPerWeek] = useState('')
  const [equipment, setEquipment] = useState<Equipment>('bodyweight')
  const ageNum = ageFromBirthday(birthday)
  const daysNum = Number(daysPerWeek)
  const copy = useCopy()
  const detailsReady = name.trim().length > 0 && ageNum != null && ageNum >= 13 && ageNum <= 100 && Number(height) > 0 && Number(weight) > 0 &&
    Number.isInteger(daysNum) && daysNum >= 1 && daysNum <= 7

  async function continueSignIn() {
    setAuthError(null)
    setAuthBusy(true)
    const err = signIn === 'apple'
      ? await signInWithApple()
      : authMode === 'login' ? await login(username, password) : await register(username, password, '')
    setAuthBusy(false)
    if (err && err !== 'canceled') setAuthError(AUTH_ERRORS[err] ?? AUTH_ERRORS.server)
    // On success the account loads and this screen comes back at the disclaimer step.
  }

  const page = { flexGrow: 1 }
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      {policy && <PrivacyPolicy onClose={() => setPolicy(false)} />}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 32 + insets.top, paddingBottom: 32 + insets.bottom }} keyboardShouldPersistTaps="handled">
          <Kicker>SolidRep</Kicker>

          {step === 0 && (
            <View style={page}>
              <View style={{ marginTop: 40, alignSelf: 'flex-start', borderRadius: 999, backgroundColor: p.sage, paddingHorizontal: 12, paddingVertical: 4 }}>
                <T size="sm" tone="primary">About 60 seconds</T>
              </View>
              <H1 mt={6} leading="tight">A first cue, not a tour.</H1>
              <T tone="muted" leading="relaxed" style={{ marginTop: 16 }}>
                Sign-in, a short disclaimer, then your profile. Body numbers stay on this device. Workouts and meals can show to friends you accept.
              </T>
              <View style={{ marginTop: 'auto', paddingTop: 24 }}>
                <Primary onPress={() => setStep(1)}>Continue</Primary>
              </View>
            </View>
          )}

          {step === 1 && (
            <View style={page}>
              <H1 mt={10}>Sign in</H1>
              <T tone="muted" style={{ marginTop: 12 }}>One account for your phone and the web. Apple or a username, same profile.</T>
              <View style={{ marginTop: 32, gap: 12 }}>
                <Choice on={signIn === 'apple'} onPress={() => { setSignIn('apple'); setAuthError(null) }} title="Continue with Apple" />
                <Choice on={signIn === 'username'} onPress={() => { setSignIn('username'); setAuthError(null) }} title="Continue with a username" />
              </View>
              {signIn === 'username' && (
                <View style={{ marginTop: 16, gap: 12 }}>
                  <Row gap={2}>
                    <Chip on={authMode === 'login'} onPress={() => setAuthMode('login')}>I have an account</Chip>
                    <Chip on={authMode === 'register'} onPress={() => setAuthMode('register')}>New account</Chip>
                  </Row>
                  <Input value={username} onChangeText={setUsername} placeholder="Username" autoCapitalize="none" autoCorrect={false} textContentType="username" />
                  <Input value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry autoCapitalize="none"
                    textContentType={authMode === 'login' ? 'password' : 'newPassword'} />
                  {authMode === 'register' && <T size="sm" tone="muted">3–32 letters or numbers. Password at least 8 characters.</T>}
                </View>
              )}
              {authError && <T size="sm" tone="leaf" style={{ marginTop: 12 }}>{authError}</T>}
              <View style={{ marginTop: 'auto', paddingTop: 24, gap: 12 }}>
                {signIn === 'apple' && Platform.OS === 'ios' ? (
                  <AppleAuthentication.AppleAuthenticationButton
                    buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                    buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                    cornerRadius={16} style={{ height: 56, width: '100%' }} onPress={() => void continueSignIn()} />
                ) : (
                  <Primary disabled={!signIn || authBusy || (signIn === 'username' && (!username.trim() || !password))} onPress={() => void continueSignIn()}>
                    {authBusy ? <ActivityIndicator color={p.primaryFg} /> : 'Continue'}
                  </Primary>
                )}
                <TextButton onPress={() => setStep(0)}>Back</TextButton>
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
              <H1 mt={8}>Your details</H1>
              <T size="sm" tone="muted" style={{ marginTop: 8 }}>Pounds and inches to start. Switch if you use metric.</T>
              <View style={{ marginTop: 24 }}><Field label="Nickname" value={name} onChange={setName} inputMode="text" /></View>
              <T size="sm" tone="muted" style={{ marginTop: 24 }}>Sex</T>
              <Row gap={2} wrap style={{ marginTop: 8 }}>
                {(Object.keys(SEX_LABEL) as Sex[]).map(key => <Chip key={key} on={sex === key} onPress={() => setSex(key)}>{SEX_LABEL[key]}</Chip>)}
              </Row>
              <View style={{ marginTop: 20 }}><BirthdayField value={birthday} onChange={setBirthday} /></View>
              <View style={{ marginTop: 20, gap: 12 }}>
                <UnitField label="Height" value={height} onChange={setHeight} options={['in', 'cm']} unit={lengthUnit}
                  onUnit={next => { const unit = next as LengthUnit; setHeight(v => shiftLength(v, lengthUnit, unit)); setLengthUnit(unit) }} />
                <UnitField label="Current weight" value={weight} onChange={setWeight} options={['lb', 'kg']} unit={weightUnit}
                  onUnit={next => { const unit = next as WeightUnit; setWeight(v => shiftMass(v, weightUnit, unit)); setWeightUnit(unit) }} />
              </View>
              <T size="sm" tone="muted" style={{ marginTop: 24 }}>Fitness level</T>
              <Row gap={2} wrap style={{ marginTop: 8 }}>
                {(Object.keys(FITNESS_LABEL) as FitnessLevel[]).map(key => <Chip key={key} on={fitness === key} onPress={() => setFitness(key)}>{FITNESS_LABEL[key]}</Chip>)}
              </Row>
              <T size="sm" tone="muted" style={{ marginTop: 24 }}>Primary goal</T>
              <Row gap={2} wrap style={{ marginTop: 8 }}>
                {(Object.keys(GOAL_LABEL) as Goal[]).map(key => <Chip key={key} on={goal === key} onPress={() => setGoal(key)}>{GOAL_LABEL[key]}</Chip>)}
              </Row>
              <View style={{ marginTop: 20 }}><Field label="Training days per week" value={daysPerWeek} onChange={setDaysPerWeek} inputMode="numeric" /></View>
              <T size="sm" tone="muted" style={{ marginTop: 24 }}>Equipment</T>
              <Row gap={2} wrap style={{ marginTop: 8 }}>
                {(Object.keys(EQUIP_LABEL) as Equipment[]).map(key => <Chip key={key} on={equipment === key} onPress={() => setEquipment(key)}>{EQUIP_LABEL[key]}</Chip>)}
              </Row>
              <T size="sm" tone="muted" style={{ marginTop: 16 }}>Birthday must make you 13 to 100. Training days are 1 to 7.</T>
              <View style={{ marginTop: 24, gap: 12 }}>
                <Primary disabled={!detailsReady} onPress={() => {
                  setUnits({ weight: weightUnit, length: lengthUnit })
                  finish({
                    name: name.trim(), sex, birthday, age: String(ageNum), height: height.trim(), weight: weight.trim(),
                    fitness, goal, daysPerWeek: String(daysNum), equipment, signIn: user?.apple ? 'apple' : null,
                  })
                }}>See today</Primary>
                <TextButton onPress={() => setStep(2)}>Back</TextButton>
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

