import AsyncStorage from '@react-native-async-storage/async-storage'

/** Same key as the web app (synced per account): the first-run user guide has been seen. */
export const ONBOARDING_KEY = 'karmo_onboarding_done'

export async function hasCompletedOnboarding(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_KEY)) !== null
  } catch {
    return false
  }
}

export async function markOnboardingComplete(): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_KEY, new Date().toISOString())
  } catch {}
}
