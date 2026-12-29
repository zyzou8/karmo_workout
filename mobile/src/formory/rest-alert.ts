import { useEffect, useState } from 'react'
import * as Notifications from 'expo-notifications'
import * as Haptics from 'expo-haptics'
import { useFormory } from './formory-store'
import type { Locale } from './i18n'

/**
 * Rest timer alerts. The timer itself is a saved end time (restEndsAt), so it keeps
 * counting when the sheet, the app, or the phone screen is closed. This schedules a
 * local notification for that end time, so iOS rings even if SolidRep isn't open.
 */

const ID = 'rest-timer'

const TEXT: Record<Locale, { title: string; body: string }> = {
  en: { title: 'Rest done', body: 'Time for your next set.' },
  'zh-Hant': { title: '休息結束', body: '該做下一組了。' },
  'zh-Hans': { title: '休息结束', body: '该做下一组了。' },
  es: { title: 'Descanso terminado', body: 'Hora de la siguiente serie.' },
  ja: { title: '休憩終了', body: '次のセットの時間です。' },
  pt: { title: 'Descanso concluído', body: 'Hora da próxima série.' },
}

// Show the banner and play the sound even while SolidRep is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
})

async function allowed(): Promise<boolean> {
  const now = await Notifications.getPermissionsAsync()
  if (now.granted) return true
  if (!now.canAskAgain) return false
  const next = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })
  return next.granted
}

let lastEnds: number | null | undefined

async function sync(endsAt: number | null, locale: Locale) {
  if (endsAt === lastEnds) return
  lastEnds = endsAt
  try {
    await Notifications.cancelScheduledNotificationAsync(ID)
    if (!endsAt || endsAt - Date.now() < 1000) return
    if (!(await allowed())) return
    if (lastEnds !== endsAt) return // changed while asking for permission
    const t = TEXT[locale] ?? TEXT.en
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: { title: t.title, body: t.body, sound: 'default', interruptionLevel: 'timeSensitive' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(endsAt) },
    })
  } catch {
    // Notifications are a bonus; the timer still works without them.
  }
}

/** Mount once in the signed-in app. */
export function useRestAlerts() {
  useEffect(() => {
    const s = useFormory.getState()
    void sync(s.restEndsAt, s.locale)
    return useFormory.subscribe((state, prev) => {
      if (state.restEndsAt !== prev.restEndsAt) void sync(state.restEndsAt, state.locale)
    })
  }, [])
}

/** Seconds left on the rest timer, ticking; buzzes once when it reaches zero in the app. */
export function useRestLeft(): { left: number; running: boolean; paused: boolean; done: boolean } {
  const restEndsAt = useFormory(s => s.restEndsAt)
  const restPaused = useFormory(s => s.restPaused)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!restEndsAt) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [restEndsAt])
  const left = restEndsAt ? Math.max(0, Math.ceil((restEndsAt - now) / 1000)) : 0
  const running = Boolean(restEndsAt && left > 0)
  const paused = restPaused != null && restPaused > 0
  const done = Boolean(restEndsAt && left === 0 && !paused)
  useEffect(() => {
    if (done && restEndsAt && Date.now() - restEndsAt < 3000) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  }, [done, restEndsAt])
  return { left: paused ? (restPaused as number) : left, running, paused, done }
}
