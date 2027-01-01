import { Modal, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthHeader from './AuthHeader.js'

/**
 * 약관 내용 보기. 지금 화면 위에 뜨므로 입력하던 값과 체크가 그대로 남는다.
 * @param {boolean} props.visible
 * @param {{ title: string, body: string }} props.term termsContent.js의 약관 하나
 * @param {() => void} props.onClose 뒤로 (안드로이드 뒤로 버튼 포함)
 */
export default function TermsDetail({ visible, term, onClose }) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <AuthHeader label="TERMS" onBack={onClose} />
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
          <Text style={styles.title} accessibilityRole="header">
            {term.title}
          </Text>
          <Text style={styles.body}>{term.body}</Text>
        </ScrollView>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { paddingTop: 8, paddingHorizontal: 24 },
  title: { fontSize: 26, lineHeight: 34, color: colors.text },
  body: { marginTop: 20, fontSize: 14, lineHeight: 23, color: colors.text2 },
})
