import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

/** 입력 화면 위 56px: 뒤로 + 가운데 작은 회색 영문 라벨 (LOG IN, SIGN UP, TERMS) */
export default function AuthHeader({ label, onBack }) {
  return (
    <View style={styles.header}>
      <Pressable onPress={onBack} style={styles.back} hitSlop={6} accessibilityRole="button" accessibilityLabel="뒤로">
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M15 5l-7 7 7 7" />
        </Svg>
      </Pressable>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.back} />
    </View>
  )
}

const styles = StyleSheet.create({
  header: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, textAlign: 'center', fontSize: 11, letterSpacing: 0.6, color: colors.muted },
})
