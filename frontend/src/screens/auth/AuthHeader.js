import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

/** 입력 화면 위 56px: 뒤로 + 가운데 작은 회색 영문 라벨 (LOG IN, SIGN UP, TERMS). onBack이 없으면 뒤로 버튼을, label이 없으면 글씨를 비운다. right는 오른쪽 끝에 놓을 것 (가입 취소) */
export default function AuthHeader({ label, onBack, right }) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable onPress={onBack} style={styles.back} hitSlop={6} accessibilityRole="button" accessibilityLabel="뒤로">
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M15 5l-7 7 7 7" />
          </Svg>
        </Pressable>
      ) : (
        <View style={styles.back} />
      )}
      {label && <Text style={styles.label}>{label}</Text>}
      {right ?? <View style={styles.back} />}
    </View>
  )
}

const styles = StyleSheet.create({
  header: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, textAlign: 'center', fontSize: 11, letterSpacing: 0.6, color: colors.muted },
})
