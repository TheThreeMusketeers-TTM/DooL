import { useEffect, useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { Text, TextInput } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { CODE_LENGTH, readCode } from '../../utils/inviteCode.js'

const BLINK_MS = 500

function Cursor() {
  const [on, setOn] = useState(true)
  useEffect(() => {
    const timer = setInterval(() => setOn((v) => !v), BLINK_MS)
    return () => clearInterval(timer)
  }, [])
  return <View style={[styles.cursor, !on && styles.cursorOff]} />
}

/**
 * 짝꿍 코드 6칸. 칸은 그림이고, 그 위에 글씨가 안 보이는 입력칸 하나를 덮어서 키보드와 붙여 넣기를 받는다.
 * @param {string} props.value 지금까지 넣은 코드
 * @param {(code: string) => void} props.onChange
 */
export default function CodeInput({ value, onChange, editable, onSubmit, style }) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={style}>
      <View style={styles.cells} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          const here = focused && i === value.length
          return (
            <View key={i} style={[styles.cell, here && styles.cellHere]}>
              {here ? (
                <Cursor />
              ) : (
                <Text style={styles.char} maxFontSizeMultiplier={1.3}>
                  {value[i] ?? ''}
                </Text>
              )}
            </View>
          )
        })}
      </View>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={(text) => onChange(readCode(text, value))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmit}
        editable={editable}
        caretHidden
        selectionColor="transparent"
        underlineColorAndroid="transparent"
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        spellCheck={false}
        // 한글 자판 대신 영문 자판이 뜨게 한다
        keyboardType={Platform.OS === 'ios' ? 'ascii-capable' : 'visible-password'}
        returnKeyType="done"
        accessibilityLabel="짝꿍 코드 6자리"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  cells: { flexDirection: 'row', justifyContent: 'space-between' },
  cell: { width: 42, height: 54, borderRadius: 12, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  cellHere: { borderWidth: 1.5, borderColor: colors.text },
  char: { fontSize: 24, color: colors.text },
  cursor: { width: 2, height: 26, backgroundColor: colors.text },
  cursorOff: { opacity: 0 },
  // 글씨를 아주 작게 둬서 어디를 눌러도 커서가 맨 뒤로 간다. opacity 0으로 숨기면 iOS에서 눌리지 않는다
  input: { ...StyleSheet.absoluteFill, padding: 0, fontSize: 1, color: 'transparent', backgroundColor: 'transparent' },
})
