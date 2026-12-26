import { Image, Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

/** 사진 한 장을 자르지 않고 화면 가득. 아무 데나 누르면 닫힌다. photo가 null이면 닫혀 있다 */
export default function PhotoViewer({ photo, onClose }) {
  const insets = useSafeAreaInsets()
  if (!photo) return null
  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={`${photo.label}, 닫기`} style={[styles.screen, { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 56 }]}>
        <Image source={{ uri: photo.uri }} style={styles.image} resizeMode="contain" />
        <View style={[styles.close, { top: insets.top + 6 }]}>
          <Text style={styles.closeText}>닫기</Text>
        </View>
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.text },
  image: { flex: 1 },
  close: { position: 'absolute', right: 20, height: 44, justifyContent: 'center' },
  closeText: { fontSize: 14, color: colors.white },
})
