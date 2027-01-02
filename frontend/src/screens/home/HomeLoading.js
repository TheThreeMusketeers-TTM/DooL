import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

// 서버에서 홈을 받기 전의 화면. 못 받았으면 다시 시도하거나 로그인 화면으로 간다
export default function HomeLoading({ failed, onRetry, onLogout }) {
  if (!failed) {
    return (
      <View style={styles.screen}>
        <ActivityIndicator color={colors.primary} accessibilityLabel="불러오는 중" />
      </View>
    )
  }
  return (
    <View style={styles.screen}>
      <Text style={styles.message}>우리 집을 불러오지 못했어요</Text>
      <Pressable onPress={onRetry} style={styles.retry} accessibilityRole="button">
        <Text style={styles.retryText}>다시 시도</Text>
      </Pressable>
      <Pressable onPress={onLogout} hitSlop={12} accessibilityRole="button">
        <Text style={styles.logout}>로그인 화면으로</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: colors.white },
  message: { fontSize: 15, color: colors.text },
  retry: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.primary },
  retryText: { fontSize: 15, color: colors.white },
  logout: { fontSize: 13, color: colors.muted },
})
