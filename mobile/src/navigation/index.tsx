import React, { useEffect, useState } from 'react'
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { SymbolView, type SFSymbol } from 'expo-symbols'
import * as Haptics from 'expo-haptics'
import HomeScreen from '../screens/HomeScreen'
import SocialScreen from '../screens/SocialScreen'
import MeScreen from '../screens/MeScreen'
import InsightScreen from '../screens/InsightScreen'
import CoachScreen from '../screens/CoachScreen'
import SettingsScreen from '../screens/SettingsScreen'
import WorkoutLogScreen from '../screens/WorkoutLogScreen'
import MotionScreen from '../screens/MotionScreen'
import BodyScreen from '../screens/BodyScreen'
import NutritionScreen from '../screens/NutritionScreen'
import ProfileScreen from '../screens/ProfileScreen'
import RegistrationScreen from '../screens/RegistrationScreen'
import OverviewScreen from '../screens/OverviewScreen'
import SharedSummaryScreen from '../screens/SharedSummaryScreen'
import { BodySummary } from '../lib/bodySummaryCore'
import { useTheme } from '../lib/theme/ThemeContext'
import { loadDisclaimerAcceptance } from '../lib/disclaimer'
import { hasSavedProfile } from '../lib/profile'
import { useAuth } from '../lib/auth/AuthContext'
import AuthScreen from '../screens/AuthScreen'
import GuideScreen from '../screens/GuideScreen'
import { hasCompletedOnboarding } from '../lib/onboarding'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useTranslation } from '../lib/i18n/LanguageContext'
import { useSR } from '../lib/i18n/sr'
import { fonts, radius, spacing } from '../theme'

export type RootStackParamList = {
  // Tabs: Social · Form · Home · Insight · Coach (Me opens from the gear)
  Social: undefined
  Form: undefined
  Home: undefined
  Insight: undefined
  Coach: { question?: string } | undefined
  // Detail screens
  Me: undefined
  Profile: { date?: string } | undefined
  Motion: undefined
  Body: undefined
  Nutrition: undefined
  WorkoutLog: { exercise?: string } | undefined
  Settings: undefined
  Guide: undefined
  Overview: undefined
  SharedSummary: { summary: BodySummary }
}

export type TabRoute = 'Social' | 'Form' | 'Home' | 'Insight' | 'Coach'
type StackParamList = Omit<RootStackParamList, TabRoute> & { Tabs: undefined }

const Stack = createNativeStackNavigator<StackParamList>()
const Tab = createBottomTabNavigator<Pick<RootStackParamList, TabRoute>>()

// SF Symbols, as in Apple's own apps: outline when idle, filled when selected.
const TAB_ICONS: Record<TabRoute, SFSymbol> = {
  Social: 'person.2',
  Form: 'camera',
  Home: 'house',
  Insight: 'chart.bar',
  Coach: 'bubble.left.and.bubble.right',
}
const TAB_FALLBACK: Record<TabRoute, string> = { Social: '☺', Form: '◎', Home: '⌂', Insight: '◔', Coach: '❝' }

function MainTabs() {
  const { colors } = useTheme()
  const sr = useSR()
  const labels: Record<TabRoute, string> = {
    Social: sr.nav.social, Form: sr.nav.form, Home: sr.nav.home, Insight: sr.nav.insight, Coach: sr.nav.coach,
  }
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenListeners={{ tabPress: () => { Haptics.selectionAsync().catch(() => {}) } }}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarLabel: labels[route.name],
        tabBarActiveTintColor: colors.olive,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: fonts.body, fontSize: 10 },
        tabBarIcon: ({ focused, color, size }) => (
          <SymbolView
            name={`${TAB_ICONS[route.name]}${focused ? '.fill' : ''}` as SFSymbol}
            tintColor={color}
            size={size - 2}
            fallback={<Text style={{ color, fontSize: size - 6 }}>{TAB_FALLBACK[route.name]}</Text>}
          />
        ),
      })}
    >
      <Tab.Screen name="Social" component={SocialScreen} />
      <Tab.Screen name="Form" component={MotionScreen} />
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Insight" component={InsightScreen} />
      <Tab.Screen name="Coach" component={CoachScreen} />
    </Tab.Navigator>
  )
}

export default function RootNavigator() {
  const { theme, colors } = useTheme()
  const { t } = useTranslation()
  const sr = useSR()
  const { status, user, retry } = useAuth()
  const [registration, setRegistration] = useState<'checking' | 'needed' | 'done'>('checking')

  // Onboarding = disclaimer & privacy + profile details. Checked after the account's data has
  // loaded, because signing in replaces what is stored on the phone.
  useEffect(() => {
    if (status !== 'ready') { setRegistration('checking'); return }
    let cancelled = false
    Promise.all([loadDisclaimerAcceptance(), hasCompletedOnboarding(), hasSavedProfile()]).then(([acceptance, guideDone, hasProfile]) => {
      if (!cancelled) setRegistration(acceptance && guideDone && hasProfile ? 'done' : 'needed')
    })
    return () => { cancelled = true }
  }, [status, user?.id])

  if (status === 'signedOut') return <AuthScreen />
  if (status === 'error') {
    return (
      <View style={[gate.center, { backgroundColor: colors.bg }]}>
        <Text style={[gate.text, { color: colors.textSecondary }]}>{t('auth.errors.loadFailed')}</Text>
        <Text style={[gate.small, { color: colors.textMuted }]}>{t('auth.errors.network')}</Text>
        <TouchableOpacity onPress={retry} style={[gate.btn, { backgroundColor: colors.primary }]}>
          <Text style={[gate.btnText, { color: colors.onPrimary }]}>{t('auth.retry')}</Text>
        </TouchableOpacity>
      </View>
    )
  }
  if (status !== 'ready' || registration === 'checking') {
    return (
      <View style={[gate.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.olive} />
      </View>
    )
  }
  if (registration === 'needed') return <RegistrationScreen onAccepted={() => setRegistration('done')} />

  const base = theme === 'dark' ? DarkTheme : DefaultTheme
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.bg,
      card: colors.bg,
      border: colors.border,
      text: colors.textPrimary,
      primary: colors.olive,
    },
  }

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          // Native iOS navigation bar: back chevron, centred title, swipe from the edge to go back.
          headerTintColor: colors.olive,
          headerStyle: { backgroundColor: colors.bg },
          headerTitleStyle: { fontFamily: fonts.heading, color: colors.textPrimary },
          headerBackTitleVisible: false,
          headerShadowVisible: true,
        }}
      >
        <Stack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen name="Me" component={MeScreen} options={{ title: sr.me.title }} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: sr.me.profile }} />
        <Stack.Screen name="Motion" component={MotionScreen} />
        <Stack.Screen name="Body" component={BodyScreen} />
        <Stack.Screen name="Nutrition" component={NutritionScreen} />
        <Stack.Screen name="WorkoutLog" component={WorkoutLogScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Guide" component={GuideScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Overview" component={OverviewScreen} />
        <Stack.Screen name="SharedSummary" component={SharedSummaryScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}

const gate = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  text: { fontFamily: fonts.bodyBold, fontSize: 16, textAlign: 'center' },
  small: { fontFamily: fonts.body, fontSize: 13, textAlign: 'center' },
  btn: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.full, marginTop: spacing.sm },
  btnText: { fontFamily: fonts.bodyBold, fontSize: 15 },
})
