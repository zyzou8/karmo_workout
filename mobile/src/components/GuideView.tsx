import React, { useMemo, useState } from 'react'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useTheme } from '../lib/theme/ThemeContext'
import { useTranslation } from '../lib/i18n/LanguageContext'
import { useAuth } from '../lib/auth/AuthContext'
import { fonts, radius, spacing } from '../theme'

/** The web app's user guide: a short walk-through of each part of the app. */
export default function GuideView({ onDone, doneLabel, skipLabel }: { onDone: () => void; doneLabel: string; skipLabel: string }) {
  const { colors } = useTheme()
  const { t, tList } = useTranslation()
  const { user } = useAuth()
  const styles = useMemo(() => createStyles(colors), [colors])
  const [index, setIndex] = useState(0)

  const steps = [
    { icon: '👋', title: t('guide.welcomeTitle').replace('{name}', user?.displayName || ''), body: t('guide.welcomeBody'), items: tList('guide.welcomeItems') },
    { icon: '🎯', title: t('home.motionTitle'), body: t('home.motionDescription'), items: tList('guide.motionTips') },
    { icon: '💪', title: t('home.bodyTitle'), body: t('home.bodyDescription'), items: tList('guide.bodyTips') },
    { icon: '🥗', title: t('home.nutritionTitle'), body: t('home.nutritionDescription'), items: tList('guide.nutritionTips') },
    { icon: '🫀', title: t('guide.progressTitle'), body: t('guide.progressBody'), items: tList('guide.progressTips') },
    { icon: '🔒', title: t('guide.accountTitle'), body: t('guide.accountBody'), items: tList('guide.accountTips') },
  ]
  const step = steps[index]
  const isLast = index === steps.length - 1

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('guide.title')}</Text>
        <TouchableOpacity onPress={onDone} hitSlop={10}><Text style={styles.skip}>{skipLabel}</Text></TouchableOpacity>
      </View>

      <View style={styles.progress} accessibilityLabel={`${index + 1} / ${steps.length}`}>
        {steps.map((_, i) => (
          <TouchableOpacity key={i} onPress={() => setIndex(i)} style={[styles.dot, { backgroundColor: i <= index ? colors.olive : colors.border }]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <View style={styles.iconCircle}><Text style={{ fontSize: 26 }}>{step.icon}</Text></View>
            <Text style={styles.count}>{index + 1} / {steps.length}</Text>
          </View>
          <Text style={styles.h1}>{step.title}</Text>
          <Text style={styles.body}>{step.body}</Text>
          {step.items.map(item => (
            <View key={item} style={styles.itemRow}>
              <View style={styles.bullet} />
              <Text style={styles.item}>{item}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.buttons}>
        {index > 0 && (
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => setIndex(i => i - 1)}>
            <Text style={styles.secondaryText}>{t('disclaimer.backButton')}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.primaryBtn} onPress={isLast ? onDone : () => setIndex(i => i + 1)}>
          <Text style={styles.primaryText}>{isLast ? doneLabel : t('guide.next')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

function createStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
    title: { fontFamily: fonts.heading, fontSize: 22, color: colors.textPrimary },
    skip: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.textMuted },
    progress: { flexDirection: 'row', gap: 6, marginBottom: spacing.xl },
    dot: { flex: 1, height: 6, borderRadius: 3 },
    card: { backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.xl },
    cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
    iconCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.sageSoft, alignItems: 'center', justifyContent: 'center' },
    count: { fontFamily: fonts.body, fontSize: 12, color: colors.textFaint },
    h1: { fontFamily: fonts.heading, fontSize: 26, color: colors.textPrimary, marginBottom: spacing.sm },
    body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary, marginBottom: spacing.lg },
    itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, marginBottom: spacing.md },
    bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.olive, marginTop: 8 },
    item: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.textPrimary },
    buttons: { flexDirection: 'row', gap: spacing.md, paddingTop: spacing.md },
    primaryBtn: { flex: 1, paddingVertical: 14, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center' },
    primaryText: { color: colors.onPrimary, fontFamily: fonts.bodyBold, fontSize: 15 },
    secondaryBtn: { paddingVertical: 14, paddingHorizontal: spacing.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.cardAlt },
    secondaryText: { color: colors.textSecondary, fontFamily: fonts.bodyBold, fontSize: 15 },
  })
}
