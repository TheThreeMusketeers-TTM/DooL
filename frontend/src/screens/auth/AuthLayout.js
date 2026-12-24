import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthHeader from './AuthHeader.js'

/**
 * 이메일 로그인·가입·약관 화면의 공통 틀: 흰 바탕, 위 헤더, 큰 제목, 내용, 맨 아래 버튼.
 * 키보드가 올라오면 겹치는 만큼만 화면을 줄이고, 내용이 넘치면 스크롤된다.
 * KeyboardAvoidingView가 자기 paddingBottom을 덮어쓰므로 하단 안전 영역은 footer에 준다.
 * @param {string} props.label  헤더의 영문 라벨
 * @param {string} props.title  큰 제목 (\n으로 줄바꿈)
 * @param {React.ReactNode} props.footer 맨 아래 (버튼 등)
 */
export default function AuthLayout({ label, title, onBack, footer, children }) {
  const insets = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView style={[styles.screen, { paddingTop: insets.top }]} behavior="padding">
      <AuthHeader label={label} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {children}
        <View style={[styles.footer, { paddingBottom: insets.bottom }]}>{footer}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { flexGrow: 1, paddingTop: 8, paddingHorizontal: 24 },
  title: { fontSize: 26, lineHeight: 34, color: colors.text },
  footer: { marginTop: 'auto', paddingTop: 12 },
})
