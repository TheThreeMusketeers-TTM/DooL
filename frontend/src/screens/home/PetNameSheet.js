import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PET_NAME_MAX } from '../../api/pet.js'
import { Text, TextInput } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

/** 펫 이름 짓기·바꾸기 창. 디데이 수정 창과 같은 모양이다 */
export default function PetNameSheet({ visible, name, onCancel, onSave }) {
  const insets = useSafeAreaInsets()
  const [draft, setDraft] = useState('')
  const trimmed = draft.trim()

  return (
    <Modal visible={visible} transparent animationType="fade" onShow={() => setDraft(name ?? '')} onRequestClose={onCancel}>
      <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="닫기" />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <Text style={styles.title}>{name ? '이름 바꾸기' : '이름 짓기'}</Text>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            maxLength={PET_NAME_MAX}
            returnKeyType="done"
            placeholder="펫 이름"
            placeholderTextColor={colors.faint}
            style={styles.input}
            accessibilityLabel="펫 이름"
          />
          <Text style={styles.count}>
            {trimmed.length}/{PET_NAME_MAX}
          </Text>
          <View style={styles.buttons}>
            <Pressable onPress={onCancel} style={[styles.button, styles.cancel]} accessibilityRole="button">
              <Text style={styles.cancelText}>취소</Text>
            </Pressable>
            <Pressable
              onPress={() => onSave(trimmed)}
              disabled={!trimmed}
              style={[styles.button, styles.save, !trimmed && styles.disabled]}
              accessibilityRole="button"
              accessibilityState={{ disabled: !trimmed }}
            >
              <Text style={styles.saveText}>저장</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { paddingTop: 20, paddingHorizontal: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.white },
  title: { fontSize: 16, color: colors.text, marginBottom: 12 },
  input: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 16,
    color: colors.text,
  },
  count: { marginTop: 6, textAlign: 'right', fontSize: 12, color: colors.faint },
  buttons: { flexDirection: 'row', gap: 8, marginTop: 16 },
  button: { flex: 1, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cancel: { backgroundColor: colors.lineSoft },
  cancelText: { fontSize: 15, color: colors.text2 },
  save: { backgroundColor: colors.primary },
  disabled: { opacity: 0.4 },
  saveText: { fontSize: 15, color: colors.white },
})
