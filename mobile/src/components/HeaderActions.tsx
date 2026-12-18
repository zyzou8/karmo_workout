import React from 'react'
import { Pressable, Text } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { SymbolView } from 'expo-symbols'
import { useTheme } from '../lib/theme/ThemeContext'
import { useTranslation } from '../lib/i18n/LanguageContext'

/** Navigation-bar button on detail screens: opens Settings (units, theme, language, coach, account). */
export default function HeaderActions() {
  const navigation = useNavigation()
  const { colors } = useTheme()
  const { t } = useTranslation()

  return (
    <Pressable
      onPress={() => navigation.navigate('Settings' as never)}
      hitSlop={10}
      style={({ pressed }) => ({ opacity: pressed ? 0.4 : 1 })}
      accessibilityRole="button"
      accessibilityLabel={t('settingsScreen.title')}
    >
      <SymbolView
        name="gearshape"
        tintColor={colors.olive}
        size={22}
        fallback={<Text style={{ color: colors.olive, fontSize: 20 }}>⚙︎</Text>}
      />
    </Pressable>
  )
}
