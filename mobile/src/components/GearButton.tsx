import React from 'react'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { IconButton } from '../ui/kit'
import { useSR } from '../lib/i18n/sr'
import type { RootStackParamList } from '../navigation'

/** Round gear button that opens Me (settings), top-right on tab pages. */
export default function GearButton() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const sr = useSR()
  return <IconButton name="gearshape" label={sr.nav.settings} onPress={() => navigation.navigate('Me')} />
}
