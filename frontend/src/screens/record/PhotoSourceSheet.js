import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

function Row({ label, muted, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Text style={[styles.rowText, muted && styles.muted]}>{label}</Text>
    </Pressable>
  )
}

/**
 * 사진을 어디서 가져올지 고르는 아래 창. 아이폰은 모달이 닫히는 중에 카메라 · 앨범을 열면 멈출 수 있어 모달로 띄우지 않는다.
 * @param {boolean} props.denied 카메라 권한이 없어서 못 찍은 경우. 설정으로 보내거나 앨범에서 고르게 한다
 * @param {(source: 'CAMERA'|'ALBUM') => void} props.onPick
 */
export default function PhotoSourceSheet({ denied, onPick, onClose }) {
  const insets = useSafeAreaInsets()
  return (
    <View style={[styles.backdrop, { top: -insets.top }]} accessibilityViewIsModal>
      <Pressable style={styles.outside} onPress={onClose} accessibilityRole="button" accessibilityLabel="닫기" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {denied && (
          <View style={styles.head}>
            <Text style={styles.title}>카메라 권한이 꺼져 있어요</Text>
            <Text style={styles.desc}>설정에서 켜거나, 앨범에서 골라 주세요</Text>
          </View>
        )}
        {denied ? (
          <Row
            label="설정 열기"
            onPress={() => {
              onClose()
              Linking.openSettings()
            }}
          />
        ) : (
          <Row label="사진 찍기" onPress={() => onPick('CAMERA')} />
        )}
        <Row label="앨범에서 고르기" onPress={() => onPick('ALBUM')} />
        <Row label="닫기" muted onPress={onClose} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  outside: { ...StyleSheet.absoluteFill, backgroundColor: colors.text, opacity: 0.35 },
  sheet: { paddingTop: 12, paddingHorizontal: 24, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.white },
  head: { paddingTop: 12, paddingBottom: 14 },
  title: { fontSize: 16, lineHeight: 23, color: colors.text, textAlign: 'center' },
  desc: { marginTop: 6, fontSize: 12, lineHeight: 19, color: colors.muted, textAlign: 'center' },
  row: { minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  rowText: { fontSize: 15, color: colors.text },
  muted: { color: colors.muted },
  pressed: { opacity: 0.6 },
})
