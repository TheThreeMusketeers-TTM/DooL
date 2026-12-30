import { useState } from 'react'
import { Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { PixelPet } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { MAX_LEVEL } from '../../utils/petGrowth.js'

/** 방이 꽉 찼을 때 새 알을 데려오기 전에 독립시킬 펫 한 마리를 고르는 창 */
export default function ReleaseSheet({ visible, pet, onCancel, onRelease }) {
  const insets = useSafeAreaInsets()
  const [picked, setPicked] = useState(null)
  const options = [
    ...(pet.companions ?? []).map((c) => ({ key: c.id, ...c, release: { releaseId: c.id } })),
    { key: 'current', kind: pet.kind, name: pet.name, accessory: pet.accessory, release: { releaseCurrent: true } },
  ]
  const chosen = options.find((o) => o.key === picked)

  return (
    <Modal visible={visible} transparent animationType="fade" onShow={() => setPicked(null)} onRequestClose={onCancel}>
      <View style={styles.wrap}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="닫기" />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <Text style={styles.title}>누구를 독립시킬까요?</Text>
          <Text style={styles.body}>방에는 세 마리까지 함께 살아요. 독립한 펫은 성장 앨범에 남아요.</Text>
          <View style={styles.cards}>
            {options.map((o) => (
              <Pressable
                key={o.key}
                onPress={() => setPicked(o.key)}
                style={[styles.card, picked === o.key && styles.picked]}
                accessibilityRole="button"
                accessibilityState={{ selected: picked === o.key }}
              >
                <PixelPet pet={o.kind} level={MAX_LEVEL} accessory={o.accessory} scale={4} />
                <Text style={styles.name}>{o.name ?? '펫'}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.buttons}>
            <Pressable onPress={onCancel} style={[styles.button, styles.cancel]} accessibilityRole="button">
              <Text style={styles.cancelText}>취소</Text>
            </Pressable>
            <Pressable
              onPress={() => onRelease(chosen.release)}
              disabled={!chosen}
              style={[styles.button, styles.confirm, !chosen && styles.disabled]}
              accessibilityRole="button"
              accessibilityState={{ disabled: !chosen }}
            >
              <Text style={styles.confirmText}>독립시키고 새 알 받기</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { paddingTop: 20, paddingHorizontal: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.white },
  title: { fontSize: 16, color: colors.text },
  body: { marginTop: 6, fontSize: 12, color: colors.text2 },
  cards: { flexDirection: 'row', gap: 8, marginTop: 16 },
  card: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 14, borderWidth: 2, borderColor: colors.border },
  picked: { borderColor: colors.primary, backgroundColor: colors.lineSoft },
  name: { fontSize: 12, color: colors.text },
  buttons: { flexDirection: 'row', gap: 8, marginTop: 16 },
  button: { height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cancel: { flex: 1, backgroundColor: colors.lineSoft },
  cancelText: { fontSize: 15, color: colors.text2 },
  confirm: { flex: 2, backgroundColor: colors.primary },
  disabled: { opacity: 0.4 },
  confirmText: { fontSize: 15, color: colors.white },
})
