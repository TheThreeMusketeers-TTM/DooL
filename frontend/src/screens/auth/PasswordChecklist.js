import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

/** 새 비밀번호 조건 네 가지. 치는 동안 맞은 것부터 보라 체크로 바뀐다. 키보드 위에 다 보이게 두 줄로 놓는다 */
export default function PasswordChecklist({ password, confirm, style }) {
  const items = [
    { label: '8자 이상', on: password.length >= 8 },
    { label: '영문 포함', on: /[A-Za-z]/.test(password) },
    { label: '숫자 포함', on: /[0-9]/.test(password) },
    { label: '두 번 똑같이', on: password.length > 0 && confirm === password },
  ]
  return (
    <View style={[styles.list, style]}>
      {items.map(({ label, on }) => (
        <View key={label} style={styles.item} accessible accessibilityLabel={`${label}, ${on ? '맞음' : '아직'}`}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={on ? colors.primary : colors.faint} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M5 12l5 5 9-10" />
          </Svg>
          <Text style={[styles.label, on && styles.labelOn]}>{label}</Text>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  list: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
  item: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontSize: 13, color: colors.muted },
  labelOn: { color: colors.primaryText },
})
