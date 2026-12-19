import React, { useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native'
import { AiText } from '../ai'
import { coachCopy, coachPrompts, type CoachAction } from '../coach'
import { dayKey, useFormory } from '../formory-store'
import { Chip, H1, Input, Kicker, Press, Row, T, alpha, usePalette } from '../ui'

function usePrompts() {
  const locale = useFormory(s => s.locale)
  const sessions = useFormory(s => s.sessions)
  const meals = useFormory(s => s.meals)
  const target = useFormory(s => s.nutritionTarget)
  const today = dayKey()
  return coachPrompts({
    locale,
    lastToday: sessions[0] ? dayKey(sessions[0].at) === today : false,
    proteinEaten: meals.filter(meal => dayKey(meal.at) === today).reduce((total, meal) => total + (meal.protein ?? 0), 0),
    proteinTarget: target?.protein ?? null,
  })
}

/** `h-10 rounded-full bg-surface px-3 text-sm text-primary` prompt pill. */
function PromptPill({ label, onPress }: { label: string; onPress: () => void }) {
  const p = usePalette()
  return (
    <Press onPress={onPress} style={{ height: 40, borderRadius: 20, backgroundColor: p.surface, paddingHorizontal: 12, justifyContent: 'center' }}>
      <T size="sm" tone="primary">{label}</T>
    </Press>
  )
}

function SendBar({ value, onChange, onSend, autoFocus }: { value: string; onChange: (v: string) => void; onSend: () => void; autoFocus?: boolean }) {
  const p = usePalette()
  return (
    <Row gap={2}>
      <Input autoFocus={autoFocus} value={value} onChangeText={onChange} placeholder="Type your question" returnKeyType="send" onSubmitEditing={onSend}
        style={{ flex: 1, minWidth: 0, paddingHorizontal: 16 }} />
      <Press onPress={onSend} style={{ height: 56, borderRadius: 16, backgroundColor: p.primary, paddingHorizontal: 16, justifyContent: 'center' }}>
        <T tone="primaryFg">Send</T>
      </Press>
    </Row>
  )
}

/** "Ask coach" sheet from Home (prototype `CoachAsk`). */
export function CoachAsk({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const p = usePalette()
  const send = useFormory(s => s.sendCoach)
  const [text, setText] = useState('')
  const prompts = usePrompts()
  const submit = () => {
    const trimmed = text.trim()
    if (!trimmed) return
    send(trimmed)
    onSent()
  }
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: alpha('#2d3621', 0.4) }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
        <View style={{ borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: p.bg, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: p.line, marginBottom: 12 }} />
          <Row gap={2} wrap style={{ marginBottom: 8 }}>
            {prompts.map(prompt => <PromptPill key={prompt.intent} label={prompt.label} onPress={() => { send(prompt.label, prompt.intent); onSent() }} />)}
          </Row>
          <SendBar autoFocus value={text} onChange={setText} onSend={submit} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

/** Coach tab (prototype `Coach`). */
export function Coach({ onAction }: { onAction: (action: CoachAction) => void }) {
  const p = usePalette()
  const messages = useFormory(s => s.coach)
  const persona = useFormory(s => s.persona)
  const setPersona = useFormory(s => s.setPersona)
  const locale = useFormory(s => s.locale)
  const meals = useFormory(s => s.meals)
  const target = useFormory(s => s.nutritionTarget)
  const copy = coachCopy(locale)
  const tone = persona <= 33 ? 'direct' : persona >= 66 ? 'gentle' : 'even'
  const today = dayKey()
  const mealsToday = meals.filter(meal => dayKey(meal.at) === today)
  const protein = Math.round(mealsToday.reduce((total, meal) => total + (meal.protein ?? 0), 0))
  const actionLabel: Record<CoachAction, string> = {
    log: copy.actionLog, meal: copy.actionMeal, advice: copy.actionAnalysis, train: copy.actionForm, timer: copy.actionRest, insight: copy.actionInsight,
  }

  return (
    <View>
      <Kicker>Coach</Kicker>
      <H1>Coach Talk</H1>
      <View style={{ marginTop: 12, borderRadius: 16, backgroundColor: p.sage, paddingHorizontal: 16, paddingVertical: 12 }}>
        <T size="sm" tone="primary">{target?.protein ? copy.proteinLine(protein, target.protein) : copy.statusNoTarget}</T>
      </View>
      <Row gap={2} style={{ marginTop: 16 }}>
        {([['direct', 16], ['even', 50], ['gentle', 84]] as const).map(([key, value]) => (
          <Chip key={key} on={tone === key} onPress={() => setPersona(value)}>{copy[key]}</Chip>
        ))}
      </Row>
      <View style={{ marginTop: 16, gap: 8 }}>
        {messages.map(message => (
          <View key={message.id} style={{ maxWidth: '90%', alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <View style={{ borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: message.role === 'user' ? p.primary : p.surface }}>
              {message.role === 'coach' && message.pending && !message.text
                ? <ActivityIndicator color={p.leaf} />
                : message.role === 'coach' && message.id !== 'hello'
                  ? <AiText text={message.text} />
                  : <T leading="relaxed" tone={message.role === 'user' ? 'primaryFg' : 'fg'} selectable>{message.id === 'hello' ? copy.hello : message.text}</T>}
            </View>
            {message.role === 'coach' && message.action && (
              <Press onPress={() => onAction(message.action as CoachAction)}
                style={{ marginTop: 8, height: 40, borderRadius: 12, backgroundColor: p.primary, paddingHorizontal: 12, justifyContent: 'center', alignSelf: 'flex-start' }}>
                <T size="sm" tone="primaryFg">{actionLabel[message.action]}</T>
              </Press>
            )}
          </View>
        ))}
      </View>
    </View>
  )
}

/** Input dock pinned above the tab bar on the Coach tab (prototype `CoachDock`). */
export function CoachDock() {
  const p = usePalette()
  const send = useFormory(s => s.sendCoach)
  const [text, setText] = useState('')
  const prompts = usePrompts()
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: p.line, backgroundColor: p.bg, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12 }}>
      <Row gap={2} wrap style={{ paddingBottom: 8 }}>
        {prompts.map(prompt => <PromptPill key={prompt.intent} label={prompt.label} onPress={() => send(prompt.label, prompt.intent)} />)}
      </Row>
      <SendBar value={text} onChange={setText} onSend={() => { send(text); setText('') }} />
    </View>
  )
}
