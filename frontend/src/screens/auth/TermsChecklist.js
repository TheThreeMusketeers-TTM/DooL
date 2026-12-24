import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

// 약관 동의 목록 (이메일 가입·소셜 가입 약관 화면이 같이 쓴다). 필수 2개 + 선택 1개
// 값은 서버 AgreementsRequest와 같은 모양: { terms, privacy, marketing }

export const NO_AGREEMENTS = { terms: false, privacy: false, marketing: false }

const ITEMS = [
  { key: 'terms', label: '[필수] 이용약관 동의' },
  { key: 'privacy', label: '[필수] 개인정보 수집·이용 동의' },
  { key: 'marketing', label: '[선택] 마케팅 정보 수신 동의' },
]

/** 필수 약관을 다 골랐는지 */
export const requiredAgreed = (value) => value.terms && value.privacy

function Check({ on }) {
  return (
    <View style={[styles.box, on && styles.boxOn]}>
      {on && (
        <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M5 12l5 5 9-10" />
        </Svg>
      )}
    </View>
  )
}

function Row({ label, on, onPress, strong }) {
  return (
    <Pressable onPress={onPress} style={styles.row} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label}>
      <Check on={on} />
      <Text style={[styles.label, strong && styles.labelStrong]}>{label}</Text>
    </Pressable>
  )
}

/**
 * @param {{ terms: boolean, privacy: boolean, marketing: boolean }} props.value
 * @param {(next: object) => void} props.onChange
 */
export default function TermsChecklist({ value, onChange, style }) {
  const all = ITEMS.every((item) => value[item.key])
  const toggleAll = () => onChange({ terms: !all, privacy: !all, marketing: !all })
  return (
    <View style={[styles.list, style]}>
      <Row label="전체 동의" on={all} onPress={toggleAll} strong />
      {ITEMS.map((item) => (
        <Row key={item.key} label={item.label} on={value[item.key]} onPress={() => onChange({ ...value, [item.key]: !value[item.key] })} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  list: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 6 },
  row: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
  box: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  boxOn: { borderColor: colors.text, backgroundColor: colors.text },
  label: { flex: 1, fontSize: 14, color: colors.text },
  labelStrong: { fontSize: 15 },
})
