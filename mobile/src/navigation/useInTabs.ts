import { useContext } from 'react'
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs'

/** True when the screen is rendered as a bottom tab (no navigation bar above it, so it needs the top safe area). */
export function useInTabs(): boolean {
  return useContext(BottomTabBarHeightContext) !== undefined
}
