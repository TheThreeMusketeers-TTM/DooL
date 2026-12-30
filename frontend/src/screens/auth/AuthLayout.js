import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthHeader from './AuthHeader.js'

const ONE_LINE = { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.7 }

/**
 * 이메일 로그인·가입·약관 화면의 공통 틀: 흰 바탕, 위 헤더, 큰 제목, 내용, 맨 아래 버튼.
 * 키보드가 올라오면 겹치는 만큼만 화면을 줄이고, 내용이 넘치면 스크롤된다.
 * KeyboardAvoidingView가 자기 paddingBottom을 덮어쓰므로 하단 안전 영역은 footer에 준다.
 * @param {string} [props.label]  헤더의 영문 라벨
 * @param {() => void} [props.onBack] 없으면 뒤로 버튼을 보여 주지 않는다
 * @param {React.ReactNode} [props.headerRight] 헤더 오른쪽 끝에 놓을 것
 * @param {string} props.title  큰 제목 (\n으로 줄바꿈)
 * @param {boolean} [props.oneLineTitle] 제목을 한 줄로. 작은 폰에서 넘치면 글씨만 조금 줄인다
 * @param {{ above: string, below: string }} [props.captions] 제목 위아래의 작은 글 (사귄 날짜 화면과 같은 모양)
 * @param {React.ReactNode} props.footer 맨 아래 (버튼 등)
 * @param {React.Ref} [props.scrollRef] 화면에서 직접 스크롤을 옮겨야 할 때
 */
export default function AuthLayout({ label, title, oneLineTitle = false, captions, onBack, headerRight, footer, scrollRef, children }) {
  const insets = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView style={[styles.screen, { paddingTop: insets.top }]} behavior="padding">
      <AuthHeader label={label} onBack={onBack} right={headerRight} />
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {captions && <Text style={styles.caption}>{captions.above}</Text>}
        <Text style={[styles.title, captions && styles.captioned]} accessibilityRole="header" {...(oneLineTitle && ONE_LINE)}>
          {title}
        </Text>
        {captions && <Text style={styles.caption}>{captions.below}</Text>}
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
  captioned: { marginVertical: 8 },
  caption: { fontSize: 13, color: colors.muted },
  footer: { marginTop: 'auto', paddingTop: 12 },
})
