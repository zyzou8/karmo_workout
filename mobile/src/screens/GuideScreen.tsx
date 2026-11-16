import React from 'react'
import { useNavigation } from '@react-navigation/native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '../lib/theme/ThemeContext'
import { useTranslation } from '../lib/i18n/LanguageContext'
import GuideView from '../components/GuideView'
import { spacing } from '../theme'

/** The user guide reopened from Settings. */
export default function GuideScreen() {
  const navigation = useNavigation()
  const { colors } = useTheme()
  const { t } = useTranslation()
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: spacing.lg }}>
      <GuideView onDone={() => navigation.goBack()} doneLabel={t('guide.done')} skipLabel={t('guide.close')} />
    </SafeAreaView>
  )
}
