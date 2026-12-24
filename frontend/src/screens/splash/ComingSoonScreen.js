import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthButton from '../auth/AuthButton.js'

/**
 * 아직 만들지 않은 온보딩 화면의 임시 자리. 진짜 화면이 생기면 AppRoot에서 바꾼다.
 * @param {string} props.title 화면 이름
 * @param {() => void} props.onNext
 */
export default function ComingSoonScreen({ title, onNext }) {
  const insets = useSafeAreaInsets()
  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: 18 + insets.bottom }]}>
      <View style={styles.center}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.desc}>준비 중인 화면이에요</Text>
      </View>
      <AuthButton label="다음" onPress={onNext} />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24, backgroundColor: colors.white },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  title: { fontSize: 26, color: colors.text },
  desc: { fontSize: 14, color: colors.muted },
})
