/**
 * SolidRep UI kit, after the Formory design: cream surfaces, deep-olive primary, Playfair titles,
 * 16–24pt rounded cards, pill chips. Built from native pieces (SF Symbols, page sheets, haptics).
 */
import React, { ReactNode, useMemo } from 'react'
import {
  ActivityIndicator, KeyboardTypeOptions, Modal, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextStyle,
  View, ViewStyle,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { SymbolView, type SFSymbol } from 'expo-symbols'
import * as Haptics from 'expo-haptics'
import { useTheme } from '../lib/theme/ThemeContext'
import { fonts } from '../theme'

export type Colors = ReturnType<typeof useTheme>['colors']

export function useKit() {
  const { colors, theme } = useTheme()
  const s = useMemo(() => kitStyles(colors), [colors])
  return { c: colors, s, dark: theme === 'dark' }
}

export const tap = () => { Haptics.selectionAsync().catch(() => {}) }
export const thud = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}) }

/* ---- icons ---- */

export function Icon({ name, size = 20, color, fallback = '•' }: { name: SFSymbol; size?: number; color: string; fallback?: string }) {
  return (
    <SymbolView name={name} size={size} tintColor={color}
      fallback={<Text style={{ color, fontSize: size - 2, lineHeight: size }}>{fallback}</Text>} />
  )
}

/** 44pt round icon button, as in the Formory top bar. */
export function IconButton({ name, onPress, label, active }: { name: SFSymbol; onPress: () => void; label: string; active?: boolean }) {
  const { c } = useKit()
  return (
    <Pressable onPress={() => { tap(); onPress() }} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => [{
        width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
        backgroundColor: active ? c.primary : c.surface, opacity: pressed ? 0.6 : 1,
      }]}>
      <Icon name={name} size={19} color={active ? c.onPrimary : c.primary} />
    </Pressable>
  )
}

/* ---- layout ---- */

/** A tab page: safe area, scroll, optional round buttons top-right. */
export function Page({ children, actions, scroll = true, refresh }: {
  children: ReactNode
  actions?: ReactNode
  scroll?: boolean
  refresh?: React.ComponentProps<typeof ScrollView>['refreshControl']
}) {
  const { c } = useKit()
  const top = actions ? <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginBottom: 8 }}>{actions}</View> : null
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top']}>
      {scroll ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled" refreshControl={refresh}>
          {top}
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12 }}>
          {top}
          {children}
        </View>
      )}
    </SafeAreaView>
  )
}

export function Kicker({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const { s } = useKit()
  return <Text style={[s.kicker, style]}>{children}</Text>
}

export function Title({ children, size = 36, style }: { children: ReactNode; size?: number; style?: StyleProp<TextStyle> }) {
  const { s } = useKit()
  return <Text style={[s.title, { fontSize: size, lineHeight: size * 1.15 }, style]} accessibilityRole="header">{children}</Text>
}

export function Muted({ children, style, small }: { children: ReactNode; style?: StyleProp<TextStyle>; small?: boolean }) {
  const { s } = useKit()
  return <Text style={[s.muted, small && { fontSize: 12 }, style]}>{children}</Text>
}

export function Body({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const { s } = useKit()
  return <Text style={[s.body, style]}>{children}</Text>
}

export function Card({ children, style, onPress, radius = 24 }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; radius?: number }) {
  const { c } = useKit()
  const base: ViewStyle = { backgroundColor: c.surface, borderRadius: radius, padding: 16 }
  if (!onPress) return <View style={[base, style]}>{children}</View>
  return (
    <Pressable onPress={() => { tap(); onPress() }} style={({ pressed }) => [base, style, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  )
}

/* ---- buttons ---- */

export function Primary({ children, onPress, disabled, busy, style, height = 56 }: {
  children: ReactNode; onPress: () => void; disabled?: boolean; busy?: boolean; style?: StyleProp<ViewStyle>; height?: number
}) {
  const { c, s } = useKit()
  const off = disabled || busy
  return (
    <Pressable onPress={() => { thud(); onPress() }} disabled={off} accessibilityRole="button" accessibilityState={{ disabled: !!off }}
      style={({ pressed }) => [s.btn, { height, backgroundColor: c.primary, opacity: off ? 0.4 : pressed ? 0.8 : 1 }, style]}>
      {busy ? <ActivityIndicator color={c.onPrimary} /> : <Text style={[s.btnText, { color: c.onPrimary }]}>{children}</Text>}
    </Pressable>
  )
}

export function Outline({ children, onPress, disabled, style, height = 48 }: {
  children: ReactNode; onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle>; height?: number
}) {
  const { c, s } = useKit()
  return (
    <Pressable onPress={() => { tap(); onPress() }} disabled={disabled} accessibilityRole="button"
      style={({ pressed }) => [s.btn, { height, borderWidth: 1, borderColor: c.line, opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }, style]}>
      <Text style={[s.btnText, { color: c.fg, fontSize: 15 }]}>{children}</Text>
    </Pressable>
  )
}

export function TextButton({ children, onPress, color }: { children: ReactNode; onPress: () => void; color?: string }) {
  const { c, s } = useKit()
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ height: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
      <Text style={[s.body, { color: color ?? c.muted, fontSize: 14 }]}>{children}</Text>
    </Pressable>
  )
}

export function Chip({ children, on, onPress }: { children: ReactNode; on: boolean; onPress: () => void }) {
  const { c, s } = useKit()
  return (
    <Pressable onPress={() => { tap(); onPress() }} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={({ pressed }) => [{ height: 40, borderRadius: 20, paddingHorizontal: 14, justifyContent: 'center',
        backgroundColor: on ? c.primary : c.surface, opacity: pressed ? 0.7 : 1 }]}>
      <Text style={[s.body, { fontSize: 14, color: on ? c.onPrimary : c.fg }]}>{children}</Text>
    </Pressable>
  )
}

export function Chips({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{children}</View>
}

/** Two-way switch styled as Formory's segmented pair. */
export function Segment<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  const { c, s } = useKit()
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {options.map(o => {
        const on = o.id === value
        return (
          <Pressable key={o.id} onPress={() => { tap(); onChange(o.id) }} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={{ flex: 1, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.primary : c.surface }}>
            <Text style={[s.body, { fontSize: 14, color: on ? c.onPrimary : c.fg }]}>{o.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/* ---- fields ---- */

export function Field({ label, value, onChange, keyboard = 'default', placeholder, autoCapitalize = 'sentences', maxLength, style }: {
  label?: string; value: string; onChange: (v: string) => void; keyboard?: KeyboardTypeOptions; placeholder?: string
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'; maxLength?: number; style?: StyleProp<TextStyle>
}) {
  const { c, s } = useKit()
  return (
    <View>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput value={value} onChangeText={onChange} keyboardType={keyboard} placeholder={placeholder} placeholderTextColor={c.textFaint}
        autoCapitalize={autoCapitalize} maxLength={maxLength} style={[s.input, style]} />
    </View>
  )
}

export function UnitField({ label, value, onChange, options, unit, onUnit }: {
  label: string; value: string; onChange: (v: string) => void; options: string[]; unit: string; onUnit: (u: string) => void
}) {
  const { c, s } = useKit()
  return (
    <View>
      <Text style={s.label}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput value={value} onChangeText={onChange} keyboardType="decimal-pad" style={[s.input, { flex: 1 }]} />
        <View style={{ flexDirection: 'row', height: 56, borderRadius: 16, backgroundColor: c.surface, padding: 4 }}>
          {options.map(o => (
            <Pressable key={o} onPress={() => { tap(); onUnit(o) }}
              style={{ paddingHorizontal: 12, borderRadius: 12, justifyContent: 'center', backgroundColor: o === unit ? c.primary : 'transparent' }}>
              <Text style={[s.body, { fontSize: 14, color: o === unit ? c.onPrimary : c.muted }]}>{o}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  )
}

/** Label / value line used on the Me page. */
export function Row({ label, value }: { label: string; value: string }) {
  const { s } = useKit()
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 4 }}>
      <Text style={[s.muted, { fontSize: 14 }]}>{label}</Text>
      <Text style={[s.body, { fontSize: 14, flexShrink: 1, textAlign: 'right' }]} numberOfLines={1}>{value}</Text>
    </View>
  )
}

/* ---- sheets ---- */

/** Native iOS page sheet with a title and Close, for Formory's bottom sheets. */
export function Sheet({ visible, title, onClose, children, closeLabel = 'Close', scroll = true }: {
  visible: boolean; title: string; onClose: () => void; children: ReactNode; closeLabel?: string; scroll?: boolean
}) {
  const { c, s } = useKit()
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <View style={{ alignItems: 'center', paddingTop: 8 }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: c.line }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12 }}>
          <Text style={[s.title, { fontSize: 26 }]} accessibilityRole="header">{title}</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
            <Text style={[s.body, { color: c.leaf, fontFamily: fonts.bodyBold, fontSize: 16 }]}>{closeLabel}</Text>
          </Pressable>
        </View>
        {scroll ? (
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
            {children}
          </ScrollView>
        ) : (
          <View style={{ flex: 1, padding: 20 }}>{children}</View>
        )}
      </View>
    </Modal>
  )
}

/* ---- styles ---- */

function kitStyles(c: Colors) {
  return StyleSheet.create({
    kicker: { color: c.leaf, fontFamily: fonts.body, fontSize: 12, letterSpacing: 2, textTransform: 'uppercase' },
    title: { color: c.primary, fontFamily: fonts.display, marginTop: 6 },
    muted: { color: c.muted, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
    body: { color: c.fg, fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
    label: { color: c.muted, fontFamily: fonts.body, fontSize: 14, marginBottom: 6 },
    btn: { borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
    btnText: { fontFamily: fonts.bodyBold, fontSize: 16 },
    input: {
      height: 56, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 14,
      color: c.fg, fontFamily: fonts.body, fontSize: 17,
    },
  })
}
