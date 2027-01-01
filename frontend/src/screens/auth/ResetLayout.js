import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthHeader from './AuthHeader.js'
import ResetStepIcon from './ResetStepIcon.js'

/**
 * 비밀번호 찾기 세 화면의 틀. AuthLayout과 여백·글씨가 같고 제목 위에 아이콘이 하나 더 있다.
 * (AuthLayout은 로그인·가입·온보딩이 같이 써서 고치지 않고 따로 둔다)
 * @param {'lock'|'mail'|'shield'} props.icon 제목 위 아이콘
 * @param {React.ReactNode} props.guide 제목 아래 안내 글. 세 화면이 크기와 간격이 같게 여기서 그린다
 * @param {React.ReactNode} props.footer 맨 아래 (버튼 등)
 * @param {React.Ref} props.scrollRef useKeepButtonVisible의 scrollRef
 */
export default function ResetLayout({ icon, title, guide, onBack, footer, scrollRef, children }) {
  const insets = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView style={[styles.screen, { paddingTop: insets.top }]} behavior="padding">
      <AuthHeader label="PASSWORD" onBack={onBack} />
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ResetStepIcon name={icon} />
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.guide} lineBreakStrategyIOS="hangul-word">
          {guide}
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
  title: { marginTop: 14, fontSize: 26, lineHeight: 34, color: colors.text },
  guide: { marginTop: 14, marginBottom: 32, fontSize: 15, lineHeight: 25, color: colors.muted },
  footer: { marginTop: 'auto', paddingTop: 12 },
})
