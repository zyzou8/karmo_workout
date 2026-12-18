import { ReactNode, useLayoutEffect } from 'react'
import { useNavigation } from '@react-navigation/native'

/**
 * Sets the native iOS navigation bar for a detail screen: title plus optional right-side actions.
 * Renders nothing itself; the back chevron and swipe-back come from the native stack.
 * `icon` and `accent` are accepted for compatibility but no longer drawn.
 */
export default function TopBar({ title, actions }: { icon?: string; title: string; accent?: string; actions?: ReactNode }) {
  const navigation = useNavigation()
  const hasActions = !!actions
  useLayoutEffect(() => {
    navigation.setOptions({ title, headerRight: hasActions ? () => actions : undefined })
    // `actions` is a fresh element every render; only re-set when its presence or the title changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation, title, hasActions])
  return null
}
