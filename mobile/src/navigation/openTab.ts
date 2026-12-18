import type { RootStackParamList, TabRoute } from './index'

type Navigator = { navigate: (...args: never[]) => void }

/**
 * Switch to a bottom tab from anywhere. Going through the root "Tabs" route closes any detail
 * screens on top, so the tab is actually visible instead of changing underneath them.
 */
export function openTab<T extends TabRoute>(navigation: Navigator, tab: T, params?: RootStackParamList[T]) {
  ;(navigation.navigate as (name: string, params: object) => void)('Tabs', { screen: tab, params })
}
