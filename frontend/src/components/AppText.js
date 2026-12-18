import { forwardRef } from 'react'
import { Text as RNText, TextInput as RNTextInput } from 'react-native'
import { FONT } from '../theme/fonts.js'

// 모든 글씨에 앱 폰트를 입힌다. react-native의 Text/TextInput 대신 이걸 쓴다
const base = { fontFamily: FONT }

export function Text({ style, ...props }) {
  return <RNText {...props} style={[base, style]} />
}

export const TextInput = forwardRef(function TextInput({ style, ...props }, ref) {
  return <RNTextInput ref={ref} {...props} style={[base, style]} />
})
