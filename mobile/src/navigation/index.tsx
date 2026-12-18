import React from 'react'
import { ActivityIndicator, View } from 'react-native'
import { useAuth } from '../lib/auth/AuthContext'
import { useFormory } from '../formory/formory-store'
import { Onboarding } from '../formory/screens/Onboarding'
import FormoryApp from '../formory/FormoryApp'
import { Primary, T, usePalette } from '../formory/ui'

/**
 * Signed out → Formory onboarding (intro, sign in). Signed in → the account's data loads, then
 * the rest of onboarding (disclaimer, details) if it isn't done yet, otherwise the app.
 */
export default function RootNavigator() {
  const p = usePalette()
  const { status, retry } = useAuth()
  const onboarded = useFormory(s => s.onboarded)

  if (status === 'signedOut') return <Onboarding key="out" signedIn={false} />
  if (status === 'error') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: p.bg }}>
        <T tone="primary" display size="2xl" center>Couldn’t load your account</T>
        <T tone="muted" center>Check your connection and try again.</T>
        <Primary onPress={retry} style={{ alignSelf: 'stretch', marginTop: 8 }}>Try again</Primary>
      </View>
    )
  }
  if (status !== 'ready') {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: p.bg }}><ActivityIndicator color={p.leaf} /></View>
  }
  if (!onboarded) return <Onboarding key="in" signedIn />
  return <FormoryApp />
}
