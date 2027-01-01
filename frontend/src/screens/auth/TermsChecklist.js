import { useState } from 'react'
import { Keyboard, Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import TermsDetail from './TermsDetail.js'
import { TERMS } from './termsContent.js'

// 약관 동의 목록 (이메일 가입·소셜 가입 약관 화면이 같이 쓴다). 필수 2개 + 선택 1개
// 값은 서버 AgreementsRequest와 같은 모양: { terms, privacy, marketing }

export const NO_AGREEMENTS = { terms: false, privacy: false, marketing: false }

/** 필수 약관을 다 골랐는지 */
export const requiredAgreed = (value) => value.terms && value.privacy

function Check({ on }) {
  return (
    <View style={[styles.check, on && styles.checkOn]}>
      {on && (
        <Svg width={9} height={9} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M5 12l5 5 9-10" />
        </Svg>
      )}
    </View>
  )
}

/** 체크 + 글씨. 전체 동의와 개별 약관이 같이 쓴다 */
function CheckButton({ label, on, onPress, style, labelStyle }) {
  return (
    <Pressable onPress={onPress} style={[styles.button, style]} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label}>
      <Check on={on} />
      <Text style={[styles.label, labelStyle]}>{label}</Text>
    </Pressable>
  )
}

/**
 * @param {{ terms: boolean, privacy: boolean, marketing: boolean }} props.value
 * @param {(next: object) => void} props.onChange
 */
export default function TermsChecklist({ value, onChange, style }) {
  // 닫히는 동안에도 글이 남아 있게 보던 약관과 열림 여부를 따로 둔다
  const [term, setTerm] = useState(TERMS[0])
  const [open, setOpen] = useState(false)

  const all = TERMS.every(({ key }) => value[key])
  const toggleAll = () => onChange({ terms: !all, privacy: !all, marketing: !all })
  const show = (next) => {
    Keyboard.dismiss()
    setTerm(next)
    setOpen(true)
  }

  return (
    <View style={style}>
      <CheckButton label="전체 동의" on={all} onPress={toggleAll} style={styles.all} labelStyle={styles.allLabel} />
      {TERMS.map((item) => (
        <View key={item.key} style={styles.row}>
          <CheckButton
            label={item.label}
            on={value[item.key]}
            onPress={() => onChange({ ...value, [item.key]: !value[item.key] })}
            style={styles.item}
            labelStyle={styles.itemLabel}
          />
          <Pressable onPress={() => show(item)} style={styles.more} accessibilityRole="button" accessibilityLabel={`${item.title} 내용 보기`}>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.faint} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M9 5l7 7-7 7" />
            </Svg>
          </Pressable>
        </View>
      ))}
      <TermsDetail visible={open} term={term} onClose={() => setOpen(false)} />
    </View>
  )
}

const PAD = 16 // 전체 동의 박스의 좌우 여백. 개별 줄의 체크도 여기에 맞춘다

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: PAD },
  label: { flex: 1 },
  all: { minHeight: 48, paddingRight: PAD, marginBottom: 2, borderRadius: 14, backgroundColor: colors.primarySoft },
  allLabel: { fontSize: 15, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center' },
  item: { flex: 1, minHeight: 44 },
  itemLabel: { fontSize: 12, color: colors.text2 },
  more: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  check: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  checkOn: { borderColor: colors.primary, backgroundColor: colors.primary },
})
