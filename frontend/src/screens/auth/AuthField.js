import { forwardRef } from 'react'
import { StyleSheet, View } from 'react-native'
import { Text, TextInput } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

// 밑줄형 입력칸. 위에 작은 회색 영문 라벨, 아래에 안내 한 줄(선택).
// hintTone: 'muted' 기본 안내 · 'ok' 통과(✓) · 'error' 다시 입력

const HINT_COLORS = { muted: colors.faint, ok: colors.primaryText, error: colors.danger }

/**
 * @param {string} props.label 영문 라벨 (EMAIL, PASSWORD …)
 * @param {string} props.hint  입력칸 아래 안내. 없으면 줄을 차지하지 않는다
 * @param {'muted'|'ok'|'error'} props.hintTone
 * @param {React.ReactNode} props.right 입력칸 오른쪽 안에 놓을 것 (남은 시간, 작은 버튼)
 * 나머지 props는 TextInput에 그대로 넘긴다. editable={false}면 글씨가 회색이다
 */
const AuthField = forwardRef(function AuthField({ label, hint, hintTone = 'muted', right, style, ...inputProps }, ref) {
  return (
    <View style={style}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          ref={ref}
          placeholderTextColor={colors.faint}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={inputProps.placeholder}
          {...inputProps}
          style={[styles.input, inputProps.editable === false && styles.readOnly]}
        />
        {right}
      </View>
      {hint ? (
        <Text style={[styles.hint, { color: HINT_COLORS[hintTone] }]} accessibilityLiveRegion="polite">
          {hint}
        </Text>
      ) : null}
    </View>
  )
})

export default AuthField

const styles = StyleSheet.create({
  label: { fontSize: 11, letterSpacing: 0.6, color: colors.muted },
  row: { height: 48, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1.5, borderBottomColor: colors.line },
  input: { flex: 1, alignSelf: 'stretch', fontSize: 16, color: colors.text, padding: 0 },
  readOnly: { color: colors.muted },
  hint: { marginTop: 6, fontSize: 10, letterSpacing: 0.6 },
})
