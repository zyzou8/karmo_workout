import React, { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { Camera, House, MessageCircle, Plus, Settings, Timer, TrendingUp, Users } from 'lucide-react-native'
import { useX } from './extra-copy'
import { useFormory } from './formory-store'
import { uiCopy } from './ui-copy'
import { useCopy, type Overlay, type Tab } from './shared'
import { Press, Sheet, T, useIsDark, usePalette } from './ui'
import { Home } from './screens/Home'
import { Train } from './screens/Train'
import { Insight } from './screens/Insight'
import { Coach, CoachAsk, CoachDock } from './screens/Coach'
import { FriendsSheet, Social, SocialSync } from './screens/Social'
import { Me, PrivacyPolicy } from './screens/Me'
import { CameraScreen, Results, type Shot } from './screens/Camera'
import { useRestAlerts, useRestLeft } from './rest-alert'
import { formatClock } from './helpers'
import { AdviceSheet, BodySheet, MealLog, RestTimer } from './screens/Sheets'

// Four tabs, Home first. Social opens from the friends button at the top of every tab.
const TABS: { id: Exclude<Tab, 'me' | 'social'>; label: 'form' | 'home' | 'insight' | 'coach'; icon: typeof House }[] = [
  { id: 'home', label: 'home', icon: House },
  { id: 'train', label: 'form', icon: Camera },
  { id: 'insight', label: 'insight', icon: TrendingUp },
  { id: 'coach', label: 'coach', icon: MessageCircle },
]

/** The signed-in app (prototype `FormoryApp`). */
export default function FormoryApp() {
  const p = usePalette()
  const dark = useIsDark()
  const insets = useSafeAreaInsets()
  const x = useX()
  const locale = useFormory(s => s.locale)
  const copy = useCopy()
  const [tab, setTab] = useState<Tab>('home')
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [friendsOpen, setFriendsOpen] = useState(false)
  const [socialRefresh, setSocialRefresh] = useState(0)
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [shootAgain, setShootAgain] = useState(0)
  const [logFocus, setLogFocus] = useState<string | null>(null)
  const [formFocus, setFormFocus] = useState<string | null>(null)
  const [formShot, setFormShot] = useState<Shot | null>(null)

  useRestAlerts()

  function openFromHome(next: Overlay | Tab) {
    if (next === 'home' || next === 'train' || next === 'insight' || next === 'coach' || next === 'social' || next === 'me') {
      setTab(next)
      setOverlay(null)
      return
    }
    setOverlay(next)
  }

  const round = (active: boolean) => ({
    width: 44, height: 44, borderRadius: 22, alignItems: 'center' as const, justifyContent: 'center' as const,
    backgroundColor: active ? p.primary : p.surface,
  })

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <StatusBar style={tab === 'train' ? 'light' : dark ? 'light' : 'dark'} />
      <SocialSync />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' && tab === 'coach' ? 'padding' : undefined}>
        {tab === 'train' ? (
          <View style={{ flex: 1 }}>
            <CameraScreen initialExercise={formFocus} shootAgain={shootAgain} onDone={shot => { setFormShot(shot); setOverlay('results') }} />
          </View>
        ) : (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 24 + insets.top, paddingHorizontal: 20, paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
            <View style={{ marginBottom: 8, flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
              {tab === 'social' ? (
                <Press label={x.friends.addCode} onPress={() => setFriendsOpen(true)} style={round(false)}>
                  <Plus size={20} color={p.primary} />
                </Press>
              ) : null}
              <Press label={x.common.friends} onPress={() => { setOverlay(null); setTab('social') }} style={round(tab === 'social')}>
                <Users size={20} color={tab === 'social' ? p.primaryFg : p.primary} />
              </Press>
              <Press label={copy.settings.title} onPress={() => { setOverlay(null); setTab('me') }} style={round(tab === 'me')}>
                <Settings size={20} color={tab === 'me' ? p.primaryFg : p.primary} />
              </Press>
            </View>
            {tab === 'home' && (
              <Home
                onOpen={next => {
                  if (next === 'log') setLogFocus(null)
                  if (next === 'camera') { setFormFocus(null); setTab('train'); setOverlay(null); return }
                  openFromHome(next)
                }}
                onContinue={exercise => { setLogFocus(exercise); setOverlay('log') }}
                onForm={exercise => { setFormFocus(exercise); setTab('train'); setOverlay(null) }}
              />
            )}
            {tab === 'social' && <Social refresh={socialRefresh} onAdd={() => setFriendsOpen(true)} />}
            {tab === 'insight' && <Insight onBody={() => setOverlay('body')} onAnalysis={() => setOverlay('advice')} />}
            {tab === 'coach' && (
              <Coach
                onAction={action => {
                  if (action === 'log') { setLogFocus(null); setOverlay('log') }
                  else if (action === 'meal') setOverlay('meal')
                  else if (action === 'advice') setOverlay('advice')
                  else if (action === 'timer') setOverlay('timer')
                  else if (action === 'train') { setFormFocus(null); setOverlay(null); setTab('train') }
                  else if (action === 'insight') { setOverlay(null); setTab('insight') }
                }}
              />
            )}
            {tab === 'me' && <Me onPrivacy={() => setPrivacyOpen(true)} />}
          </ScrollView>
        )}
        {tab === 'coach' && <CoachDock />}
      </KeyboardAvoidingView>

      {overlay !== 'timer' && <RestPill lift={tab === 'coach' ? 120 : tab === 'train' ? 136 : 0} onOpen={() => setOverlay('timer')} />}

      {/* phone-tabs: border-t border-line bg-bg px-2 pt-2, 5 columns of h-14 buttons */}
      <View style={{ borderTopWidth: 1, borderTopColor: p.line, backgroundColor: p.bg, paddingHorizontal: 8, paddingTop: 8, paddingBottom: Math.max(12, insets.bottom) }}>
        <View style={{ flexDirection: 'row' }}>
          {TABS.map(item => {
            const Icon = item.icon
            const on = tab === item.id
            return (
              <Press key={item.id} label={copy.nav[item.label]} onPress={() => { setOverlay(null); if (item.id === 'train') setFormFocus(null); setTab(item.id) }}
                style={{ flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 16 }}>
                <Icon size={20} strokeWidth={on ? 2.4 : 1.8} color={on ? p.primary : p.muted} />
                <T size="xs" tone={on ? 'primary' : 'muted'}>{copy.nav[item.label]}</T>
              </Press>
            )
          })}
        </View>
      </View>

      {overlay === 'results' && <Results shot={formShot} onClose={() => setOverlay(null)} onAgain={() => { setShootAgain(n => n + 1); setOverlay(null) }} />}
      {overlay === 'meal' && <MealLog onClose={() => setOverlay(null)} onHome={() => { setOverlay(null); setTab('home') }} />}
      {overlay === 'timer' && <RestTimer onClose={() => setOverlay(null)} />}
      {overlay === 'body' && <BodySheet onClose={() => setOverlay(null)} />}
      {overlay === 'log' && (
        <Sheet title={uiCopy(locale).log.sheet} onClose={() => setOverlay(null)}>
          <Train focus={logFocus} />
        </Sheet>
      )}
      {overlay === 'advice' && <AdviceSheet onClose={() => setOverlay(null)} />}
      {overlay === 'ask' && <CoachAsk onClose={() => setOverlay(null)} onSent={() => { setOverlay(null); setTab('coach') }} />}
      {friendsOpen && <FriendsSheet onClose={() => { setFriendsOpen(false); setSocialRefresh(n => n + 1) }} />}
      {privacyOpen && <PrivacyPolicy onClose={() => setPrivacyOpen(false)} />}
    </View>
  )
}

/** Floating rest timer above the tab bar, on every tab, while a rest is running. */
function RestPill({ onOpen, lift }: { onOpen: () => void; lift: number }) {
  const p = usePalette()
  const insets = useSafeAreaInsets()
  const r = uiCopy(useFormory(s => s.locale)).rest
  const restEndsAt = useFormory(s => s.restEndsAt)
  const { left, running, paused, done } = useRestLeft()
  const recentDone = done && restEndsAt != null && Date.now() - restEndsAt < 10 * 60 * 1000
  if (!running && !paused && !recentDone) return null
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 8 + 56 + Math.max(12, insets.bottom) + 12 + lift, alignItems: 'center' }}>
      <Press label={r.sheet} onPress={onOpen}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: done ? p.leaf : p.primary,
          shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }}>
        <Timer size={16} color={p.primaryFg} />
        <T tone="primaryFg">{done ? r.done : paused ? `${r.paused} · ${formatClock(left)}` : formatClock(left)}</T>
      </Press>
    </View>
  )
}
