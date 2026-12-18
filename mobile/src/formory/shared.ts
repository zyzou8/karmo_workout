import { useFormory } from './formory-store'
import { COPY } from './i18n'

export type Tab = 'social' | 'train' | 'home' | 'insight' | 'coach' | 'me'
export type Overlay = null | 'camera' | 'results' | 'meal' | 'timer' | 'body' | 'log' | 'advice' | 'ask'

/** The prototype's `useCopy()`: interface copy for the chosen language. */
export function useCopy() {
  const locale = useFormory(s => s.locale)
  return COPY[locale] ?? COPY.en
}
