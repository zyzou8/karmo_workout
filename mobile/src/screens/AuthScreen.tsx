import React, { useEffect, useMemo, useState } from 'react'
import * as AppleAuthentication from 'expo-apple-authentication'
import { useSR } from '../lib/i18n/sr'
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '../lib/theme/ThemeContext'
import { useTranslation } from '../lib/i18n/LanguageContext'
import { useAuth } from '../lib/auth/AuthContext'
import { fonts, radius, spacing } from '../theme'

type Mode = 'login' | 'register'

/** Sign in / create account — shown before anything else, same accounts as the web app. */
export default function AuthScreen() {
  const { colors } = useTheme()
  const { t } = useTranslation()
  const { login, register, signInWithApple } = useAuth()
  const sr = useSR()
  const { theme } = useTheme()
  const [appleReady, setAppleReady] = useState(false)
  const [appleError, setAppleError] = useState(false)
  useEffect(() => { AppleAuthentication.isAvailableAsync().then(setAppleReady).catch(() => setAppleReady(false)) }, [])

  const apple = async () => {
    setAppleError(false)
    setError(null)
    const err = await signInWithApple()
    if (err === 'canceled' || !err) return
    setAppleError(true)
  }
  const styles = useMemo(() => createStyles(colors), [colors])

  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const switchMode = (m: Mode) => { setMode(m); setError(null); setPassword(''); setConfirm('') }

  const submit = async () => {
    setError(null)
    if (mode === 'register') {
      if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username.trim())) return setError('invalidUsername')
      if (password.length < 8) return setError('weakPassword')
      if (password !== confirm) return setError('passwordMismatch')
    } else if (!username.trim() || !password) {
      return setError('invalidCredentials')
    }
    setBusy(true)
    const err = mode === 'login' ? await login(username, password) : await register(username, password, displayName)
    setBusy(false)
    if (err) setError(err)
  }

  const field = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    opts: { secure?: boolean; hint?: string; optional?: boolean; autoComplete?: 'username' | 'password' | 'new-password' | 'name' } = {},
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {opts.optional && <Text style={styles.optional}> ({t('auth.optional')})</Text>}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        secureTextEntry={opts.secure && !showPassword}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={opts.autoComplete}
        textContentType={opts.autoComplete === 'username' ? 'username' : opts.autoComplete === 'new-password' ? 'newPassword' : opts.autoComplete === 'password' ? 'password' : 'name'}
        placeholderTextColor={colors.textFaint}
        style={styles.input}
        editable={!busy}
      />
      {opts.hint && <Text style={styles.hint}>{opts.hint}</Text>}
    </View>
  )

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.kicker}>{sr.auth.kicker}</Text>
          <Text style={styles.hero} accessibilityRole="header">{sr.auth.title}</Text>
          <Text style={styles.subtitle}>{sr.auth.sub}</Text>

          {appleReady && (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={theme === 'dark' ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={16}
              style={styles.appleBtn}
              onPress={apple}
            />
          )}
          {appleError && <Text style={styles.error} accessibilityRole="alert">{sr.auth.appleFailed}</Text>}
          {appleReady && (
            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>{sr.auth.or}</Text>
              <View style={styles.orLine} />
            </View>
          )}

          {/* Sign in / Create account switch */}
          <View style={styles.segment}>
            {(['login', 'register'] as const).map(m => (
              <TouchableOpacity key={m} onPress={() => switchMode(m)} style={[styles.segBtn, mode === m && styles.segBtnActive]}
                accessibilityRole="tab" accessibilityState={{ selected: mode === m }}>
                <Text style={[styles.segText, mode === m && styles.segTextActive]}>{m === 'login' ? t('auth.loginTab') : t('auth.registerTab')}</Text>
              </TouchableOpacity>
            ))}
          </View>


          {field(t('auth.username'), username, setUsername, { autoComplete: 'username', hint: mode === 'register' ? t('auth.usernameHint') : undefined })}
          {mode === 'register' && field(t('auth.displayName'), displayName, setDisplayName, { optional: true, autoComplete: 'name' })}
          {field(t('auth.password'), password, setPassword, {
            secure: true,
            autoComplete: mode === 'login' ? 'password' : 'new-password',
            hint: mode === 'register' ? t('auth.passwordHint') : undefined,
          })}
          {mode === 'register' && field(t('auth.confirmPassword'), confirm, setConfirm, { secure: true, autoComplete: 'new-password' })}

          <TouchableOpacity onPress={() => setShowPassword(s => !s)} style={styles.showBtn}>
            <Text style={styles.showText}>{showPassword ? t('auth.hide') : t('auth.show')} {t('auth.password').toLowerCase()}</Text>
          </TouchableOpacity>

          {error && <Text style={styles.error} accessibilityRole="alert">{t(`auth.errors.${error}`)}</Text>}

          <TouchableOpacity style={[styles.primaryBtn, busy && { opacity: 0.6 }]} onPress={submit} disabled={busy}>
            {busy
              ? <ActivityIndicator color={colors.onPrimary} />
              : <Text style={styles.primaryText}>{mode === 'login' ? t('auth.loginButton') : t('auth.registerButton')}</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => switchMode(mode === 'login' ? 'register' : 'login')} style={styles.switchRow}>
            <Text style={styles.switchText}>
              {mode === 'login' ? t('auth.noAccount') : t('auth.haveAccount')}{' '}
              <Text style={styles.switchLink}>{mode === 'login' ? t('auth.registerTab') : t('auth.loginTab')}</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function createStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    scroll: { padding: spacing.xl, paddingBottom: spacing.xxl * 2 },
    kicker: { color: colors.leaf, fontFamily: fonts.body, fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', marginTop: spacing.lg },
    hero: { color: colors.primary, fontFamily: fonts.display, fontSize: 40, lineHeight: 46, marginTop: spacing.md },
    appleBtn: { height: 54, width: '100%', marginBottom: spacing.md },
    orRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.lg },
    orLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
    orText: { color: colors.muted, fontFamily: fonts.body, fontSize: 13 },
    segment: { flexDirection: 'row', backgroundColor: colors.cardAlt, borderRadius: radius.full, padding: 4, marginBottom: spacing.xl },
    segBtn: { flex: 1, paddingVertical: 10, borderRadius: radius.full, alignItems: 'center' },
    segBtnActive: { backgroundColor: colors.primary },
    segText: { color: colors.textMuted, fontFamily: fonts.bodyBold, fontSize: 14 },
    segTextActive: { color: colors.onPrimary },
    h1: { color: colors.textPrimary, fontFamily: fonts.heading, fontSize: 30, marginBottom: spacing.xs },
    subtitle: { color: colors.muted, fontFamily: fonts.body, fontSize: 15, lineHeight: 22, marginTop: spacing.sm, marginBottom: spacing.xl },
    field: { marginBottom: spacing.lg },
    label: { color: colors.textSecondary, fontFamily: fonts.bodyBold, fontSize: 13, marginBottom: 6 },
    optional: { color: colors.textFaint, fontFamily: fonts.body },
    input: {
      height: 52, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
      paddingHorizontal: spacing.lg, color: colors.textPrimary, fontFamily: fonts.body, fontSize: 16,
    },
    hint: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 12, marginTop: 4 },
    showBtn: { alignSelf: 'flex-start', paddingVertical: 4, marginBottom: spacing.md },
    showText: { color: colors.olive, fontFamily: fonts.bodyBold, fontSize: 13 },
    error: {
      color: colors.red, fontFamily: fonts.body, fontSize: 14, marginBottom: spacing.md,
      backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: radius.md, padding: spacing.md,
    },
    primaryBtn: { height: 56, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
    primaryText: { color: colors.onPrimary, fontFamily: fonts.bodyBold, fontSize: 16 },
    switchRow: { alignItems: 'center', marginTop: spacing.xl },
    switchText: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 14 },
    switchLink: { color: colors.olive, fontFamily: fonts.bodyBold },
  })
}
