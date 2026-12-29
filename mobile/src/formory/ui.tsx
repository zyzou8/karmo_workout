/**
 * Formory UI primitives for React Native — a direct translation of the prototype's Tailwind
 * classes (design/formory-ui-source/src/styles.css + components/formory/app.tsx).
 * Sizes follow Tailwind: 1 unit = 4pt; text-xs 12, sm 14, base 16, lg 18, 2xl 24, 3xl 30, 4xl 36.
 */
import React, { ReactNode, createContext, useContext } from 'react'
import {
  Image, ImageStyle, KeyboardAvoidingView, KeyboardTypeOptions, Modal, Platform, Pressable, ScrollView, StyleProp, Text,
  TextInput, TextStyle, View, ViewStyle, useColorScheme,
} from 'react-native'
import * as Haptics from 'expo-haptics'
import { SvgXml } from 'react-native-svg'
import { useFormory } from './formory-store'
import { exerciseArt, mealArt } from '../ui/art'
import { extraCopy } from './extra-copy'

/* ---- colours (styles.css @theme and [data-theme=dark]) ---- */

const LIGHT = {
  stage: '#e4ebdd', bg: '#f9faf8', surface: '#f3f6ef', fg: '#262626', muted: '#5c6654',
  primary: '#2d3621', primaryFg: '#f9faf8', sage: '#b9c9a5', leaf: '#647849', line: '#d5decc',
}
const DARK: typeof LIGHT = {
  stage: '#0e1110', bg: '#141816', surface: '#1c221c', fg: '#e8eee9', muted: '#8b958e',
  primary: '#d7e4c8', primaryFg: '#141816', sage: '#31402c', leaf: '#b9c9a5', line: '#2a332c',
}
export type Palette = typeof LIGHT

const PaletteContext = createContext<Palette>(LIGHT)

/** Follows the theme chosen in Me (light / dark / system). */
export function PaletteProvider({ children }: { children: ReactNode }) {
  const mode = useFormory(s => s.theme)
  const system = useColorScheme()
  const dark = mode === 'dark' || (mode === 'system' && system === 'dark')
  return <PaletteContext.Provider value={dark ? DARK : LIGHT}>{children}</PaletteContext.Provider>
}
export const usePalette = () => useContext(PaletteContext)
export const useIsDark = () => usePalette() === DARK

/** `bg-primary/40` and friends. */
export function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

export const tick = () => { Haptics.selectionAsync().catch(() => {}) }

/* ---- type ---- */

export const FONT = { display: 'PlayfairDisplay_500Medium', sans: 'Lato_400Regular', sansBold: 'Lato_700Bold' }

const SIZE = { xs: [12, 16], '11': [11, 15], sm: [14, 20], base: [16, 24], lg: [18, 28], xl: [20, 28], '2xl': [24, 32], '3xl': [30, 36], '4xl': [36, 40], '5xl': [48, 48] } as const
export type Size = keyof typeof SIZE
type Tone = keyof Palette

/**
 * Text with Formory's defaults. `display` = Playfair (h1/h2/h3); `leading`: tight 1.25, none 1, relaxed 1.625.
 */
export function T({ size = 'base', tone = 'fg', display, leading, kicker, center, lines, style, children, selectable }: {
  size?: Size; tone?: Tone; display?: boolean; leading?: 'tight' | 'none' | 'relaxed'; kicker?: boolean; center?: boolean
  lines?: number; style?: StyleProp<TextStyle>; children?: ReactNode; selectable?: boolean
}) {
  const p = usePalette()
  const [fs, lh] = SIZE[size]
  const lineHeight = leading === 'tight' ? fs * 1.25 : leading === 'none' ? fs * 1.08 : leading === 'relaxed' ? fs * 1.625 : lh
  return (
    <Text numberOfLines={lines} selectable={selectable} accessibilityRole={display ? 'header' : undefined}
      style={[{ color: p[tone], fontSize: fs, lineHeight, fontFamily: display ? FONT.display : FONT.sans },
        kicker && { letterSpacing: fs * 0.1, textTransform: 'uppercase', color: tone === 'fg' ? p.leaf : p[tone] },
        center && { textAlign: 'center' }, style]}>
      {children}
    </Text>
  )
}

/** `text-xs tracking-widest text-leaf uppercase` */
export const Kicker = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) =>
  <T size="xs" kicker style={style}>{children}</T>

/** `h1.text-4xl.text-primary` with optional top margin (Tailwind units). */
export const H1 = ({ children, mt = 2, size = '4xl', leading }: { children: ReactNode; mt?: number; size?: Size; leading?: 'tight' }) =>
  <T size={size} tone="primary" display leading={leading} style={{ marginTop: mt * 4 }}>{children}</T>

/* ---- buttons ---- */

type PressProps = { onPress?: () => void; disabled?: boolean; style?: StyleProp<ViewStyle>; label?: string }

function Press({ onPress, disabled, style, label, children }: PressProps & { children: ReactNode }) {
  return (
    <Pressable onPress={onPress ? () => { tick(); onPress() } : undefined} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [style, disabled ? { opacity: 0.4 } : pressed ? { opacity: 0.7 } : null]}>
      {children}
    </Pressable>
  )
}
export { Press }

/** `h-14 w-full rounded-2xl bg-primary text-base text-primary-fg` */
export function Primary({ children, onPress, disabled, style, height = 56 }: PressProps & { children: ReactNode; height?: number }) {
  const p = usePalette()
  return (
    <Press onPress={onPress} disabled={disabled}
      style={[{ height, borderRadius: 16, backgroundColor: p.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, flexDirection: 'row', gap: 8 }, style]}>
      {typeof children === 'string' ? <T tone="primaryFg">{children}</T> : children}
    </Press>
  )
}

/** `h-12 rounded-2xl border border-line` (height adjustable). */
export function Outline({ children, onPress, disabled, style, height = 48 }: PressProps & { children: ReactNode; height?: number }) {
  const p = usePalette()
  return (
    <Press onPress={onPress} disabled={disabled}
      style={[{ height, borderRadius: 16, borderWidth: 1, borderColor: p.line, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, flexDirection: 'row', gap: 6 }, style]}>
      {typeof children === 'string' ? <T>{children}</T> : children}
    </Press>
  )
}

/** `h-12 w-full text-sm text-muted` */
export const TextButton = ({ children, onPress }: { children: ReactNode; onPress: () => void }) => (
  <Press onPress={onPress} style={{ height: 48, alignItems: 'center', justifyContent: 'center' }}>
    <T size="sm" tone="muted">{children}</T>
  </Press>
)

/** `h-14 rounded-2xl border px-4 text-left` — selected: border-primary bg-sage. */
export function Choice({ title, on, onPress }: { title: string; on: boolean; onPress: () => void }) {
  const p = usePalette()
  return (
    <Press onPress={onPress} style={{ height: 56, borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, justifyContent: 'center',
      borderColor: on ? p.primary : p.line, backgroundColor: on ? p.sage : p.surface }}>
      <T>{title}</T>
    </Press>
  )
}

/** `h-10 rounded-full px-3 text-sm` — on: bg-primary text-primary-fg, off: bg-surface. */
export function Chip({ children, on, onPress, bg }: { children: ReactNode; on: boolean; onPress: () => void; bg?: string }) {
  const p = usePalette()
  return (
    <Press onPress={onPress} style={{ height: 40, borderRadius: 20, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: on ? p.primary : bg ?? p.surface }}>
      <T size="sm" tone={on ? 'primaryFg' : 'fg'}>{children}</T>
    </Press>
  )
}

export const Row = ({ children, gap = 2, wrap, style }: { children: ReactNode; gap?: number; wrap?: boolean; style?: StyleProp<ViewStyle> }) =>
  <View style={[{ flexDirection: 'row', gap: gap * 4, flexWrap: wrap ? 'wrap' : 'nowrap', alignItems: 'center' }, style]}>{children}</View>

/** `grid grid-cols-N gap-G` */
export function Grid({ cols = 2, gap = 2, children, style }: { cols?: number; gap?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const items = React.Children.toArray(children)
  const rows: ReactNode[][] = []
  for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols))
  return (
    <View style={[{ gap: gap * 4 }, style]}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: gap * 4 }}>
          {r.map((c, j) => <View key={j} style={{ flex: 1, minWidth: 0 }}>{c}</View>)}
          {r.length < cols && Array.from({ length: cols - r.length }, (_, k) => <View key={`e${k}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  )
}

/* ---- fields ---- */

const inputStyle = (p: Palette): TextStyle => ({
  height: 56, borderRadius: 16, borderWidth: 1, borderColor: p.line, backgroundColor: p.surface, paddingHorizontal: 12,
  color: p.fg, fontFamily: FONT.sans, fontSize: 16,
})

type Mode = 'decimal' | 'text' | 'numeric'
const keyboard = (m: Mode): KeyboardTypeOptions => (m === 'decimal' ? 'decimal-pad' : m === 'numeric' ? 'number-pad' : 'default')

/** `label > span.text-sm.text-muted + input.mt-1.h-14…` */
export function Field({ label, value, onChange, inputMode = 'decimal', placeholder, style }: {
  label?: string; value: string; onChange: (v: string) => void; inputMode?: Mode; placeholder?: string; style?: StyleProp<TextStyle>
}) {
  const p = usePalette()
  return (
    <View>
      {label ? <T size="sm" tone="muted">{label}</T> : null}
      <TextInput value={value} onChangeText={onChange} keyboardType={keyboard(inputMode)} placeholder={placeholder}
        placeholderTextColor={alpha(p.muted, 0.6)} autoCapitalize={inputMode === 'text' ? 'sentences' : 'none'}
        style={[inputStyle(p), { marginTop: label ? 4 : 0 }, style]} />
    </View>
  )
}

export function Input(props: React.ComponentProps<typeof TextInput>) {
  const p = usePalette()
  return <TextInput placeholderTextColor={alpha(p.muted, 0.6)} {...props} style={[inputStyle(p), props.style]} />
}

/** Number field with a lb|kg (or in|cm) switch, `UnitField` in the prototype. */
export function UnitField({ label, value, onChange, options, unit, onUnit }: {
  label: string; value: string; onChange: (v: string) => void; options: string[]; unit: string; onUnit: (u: string) => void
}) {
  const p = usePalette()
  return (
    <View>
      <T size="sm" tone="muted">{label}</T>
      <Row gap={2} style={{ marginTop: 4 }}>
        <TextInput value={value} onChangeText={onChange} keyboardType="decimal-pad" style={[inputStyle(p), { flex: 1, minWidth: 0 }]} />
        <View style={{ flexDirection: 'row', height: 56, borderRadius: 16, backgroundColor: p.surface, padding: 4 }}>
          {options.map(o => (
            <Press key={o} onPress={() => onUnit(o)} style={{ height: '100%', borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: o === unit ? p.primary : 'transparent' }}>
              <T size="sm" tone={o === unit ? 'primaryFg' : 'muted'}>{o}</T>
            </Press>
          ))}
        </View>
      </Row>
    </View>
  )
}

/** Pill switch (`flex rounded-full bg-surface p-1` with h-10 px-4 buttons). */
export function Pills({ options, value, onChange, bg }: { options: readonly string[]; value: string; onChange: (v: string) => void; bg?: string }) {
  const p = usePalette()
  return (
    <View style={{ flexDirection: 'row', borderRadius: 999, backgroundColor: bg ?? p.surface, padding: 4 }}>
      {options.map(o => (
        <Press key={o} onPress={() => onChange(o)} style={{ height: 40, borderRadius: 999, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: value === o ? p.primary : 'transparent' }}>
          <T size="sm" tone={value === o ? 'primaryFg' : 'muted'}>{o}</T>
        </Press>
      ))}
    </View>
  )
}

/* ---- surfaces ---- */

/** `rounded-3xl bg-surface p-4` (radius 24) or `rounded-2xl` (16). */
export function Surface({ children, style, radius = 24, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; radius?: number; onPress?: () => void }) {
  const p = usePalette()
  const base: ViewStyle = { backgroundColor: p.surface, borderRadius: radius, padding: 16 }
  return onPress ? <Press onPress={onPress} style={[base, style]}>{children}</Press> : <View style={[base, style]}>{children}</View>
}

/** Dashed attach button: `h-14 rounded-2xl border border-dashed border-leaf text-leaf`. */
export function Dashed({ children, onPress, disabled, style }: PressProps & { children: ReactNode }) {
  const p = usePalette()
  return (
    <Press onPress={onPress} disabled={disabled}
      style={[{ height: 56, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: p.leaf, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 12 }, style]}>
      {children}
    </Press>
  )
}

/** Bottom sheet: dimmed backdrop (bg-primary/40), rounded-t-3xl, handle, title + Close. */
export function Sheet({ title, onClose, children, closeLabel: closeGiven }: { title: string; onClose: () => void; children: ReactNode; closeLabel?: string }) {
  const locale = useFormory(s => s.locale)
  const closeLabel = closeGiven ?? extraCopy(locale).common.close
  const p = usePalette()
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: alpha('#2d3621', 0.4), justifyContent: 'flex-end' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={closeLabel} />
        <View style={{ maxHeight: '88%', backgroundColor: p.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: p.line, marginBottom: 12 }} />
            <Row style={{ justifyContent: 'space-between' }}>
              <T size="2xl" tone="primary" display style={{ flex: 1 }}>{title}</T>
              <Press onPress={onClose} style={{ height: 40, paddingHorizontal: 8, justifyContent: 'center' }}>
                <T size="sm" tone="muted">{closeLabel}</T>
              </Press>
            </Row>
            <View style={{ marginTop: 8 }}>{children}</View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

/** Full-screen layer over the app (Results, Privacy policy). */
export function Layer({ children, scroll }: { children: ReactNode; scroll?: boolean }) {
  const p = usePalette()
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen">
      <View style={{ flex: 1, backgroundColor: p.bg }}>
        {scroll ? <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 60, paddingBottom: 40 }}>{children}</ScrollView> : children}
      </View>
    </Modal>
  )
}

/* ---- art ---- */

/** `size-20 shrink-0 rounded-2xl bg-sage object-cover` */
export function ExerciseArt({ name, size = 80, radius = 16, style }: { name: string; size?: number; radius?: number; style?: StyleProp<ImageStyle> }) {
  const p = usePalette()
  return <Image source={exerciseArt(name)} style={[{ width: size, height: size, borderRadius: radius, backgroundColor: p.sage }, style]} />
}
/** A meal's own icon (SVG drawn by the AI, or a photo thumbnail); falls back to the meal-type picture. */
export function MealIcon({ icon, type, size = 64, radius = 16 }: { icon?: string | null; type: string; size?: number; radius?: number }) {
  const p = usePalette()
  if (icon?.startsWith('data:image/')) {
    return <Image source={{ uri: icon }} style={{ width: size, height: size, borderRadius: radius, backgroundColor: p.sage }} />
  }
  if (icon?.startsWith('<svg')) {
    return (
      <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <SvgXml xml={icon} width={size * 0.9} height={size * 0.9} />
      </View>
    )
  }
  return <MealTypeArt type={type} size={size} radius={radius} />
}

export function MealTypeArt({ type, size = 64, radius = 16 }: { type: string; size?: number; radius?: number }) {
  const p = usePalette()
  return <Image source={mealArt(type)} style={{ width: size, height: size, borderRadius: radius, backgroundColor: p.sage }} />
}
