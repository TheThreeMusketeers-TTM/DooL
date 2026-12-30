import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native'
import { Text } from './AppText.js'
import { colors } from '../theme/colors.js'

const DIALOG_COLORS = {
  bg: '#F8F7F4',
  card: '#FFFFFF',
  border: '#E5E3DD',
  primary: '#7C69C4',
  dangerBg: '#E25B72',
  dangerSoft: '#FDECF0',
  dangerBorder: '#F3C7D1',
  textMuted: '#8B8780',
}

/**
 * DooL 공용 커스텀 확인 팝업 (DL-64).
 * - cancelLabel={null}이면 버튼 하나짜리 알림이 된다. 화면에서는 보통 dialog.js의 showDialog로 띄운다.
 * - OS 기본 Alert 대신 도트 폰트(Galmuri9)와 앱 컬러로 통일된 삭제/확인 다이얼로그를 제공한다.
 */
export default function ConfirmDialogModal({
  visible,
  title,
  message,
  confirmLabel = '확인',
  cancelLabel = '취소',
  destructive = false,
  loading = false,
  onCancel,
  onConfirm,
  onDismiss = onCancel,
}) {
  if (!visible) return null

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => !loading && onDismiss?.()}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => !loading && onDismiss?.()}
          accessibilityLabel="확인 팝업 닫기"
        />

        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={[styles.iconBadge, destructive ? styles.iconBadgeDanger : styles.iconBadgePrimary]}>
            <Text style={[styles.iconText, destructive ? styles.iconTextDanger : styles.iconTextPrimary]}>
              {destructive || cancelLabel === null ? '!' : '?'}
            </Text>
          </View>

          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}

          <View style={styles.buttonRow}>
            {cancelLabel !== null && (
              <Pressable
                onPress={() => !loading && onCancel?.()}
                disabled={loading}
                style={({ pressed }) => [styles.btn, styles.cancelBtn, loading && styles.disabled, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={cancelLabel}
              >
                <Text style={styles.cancelText}>{cancelLabel}</Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => !loading && onConfirm?.()}
              disabled={loading}
              style={({ pressed }) => [
                styles.btn,
                destructive ? styles.dangerBtn : styles.primaryBtn,
                loading && styles.disabled,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.confirmText}>{confirmLabel}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 22, 38, 0.54)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  dialog: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: DIALOG_COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DIALOG_COLORS.border,
    paddingTop: 22,
    paddingBottom: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  iconBadgeDanger: {
    backgroundColor: DIALOG_COLORS.dangerSoft,
    borderColor: DIALOG_COLORS.dangerBorder,
  },
  iconBadgePrimary: {
    backgroundColor: '#F1EEF9',
    borderColor: '#CFC6EE',
  },
  iconText: {
    fontSize: 18,
  },
  iconTextDanger: {
    color: DIALOG_COLORS.dangerBg,
  },
  iconTextPrimary: {
    color: DIALOG_COLORS.primary,
  },
  title: {
    fontSize: 15,
    color: colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  message: {
    fontSize: 12,
    lineHeight: 19,
    color: DIALOG_COLORS.textMuted,
    textAlign: 'center',
    marginBottom: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
  },
  btn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 12,
  },
  cancelBtn: {
    backgroundColor: DIALOG_COLORS.bg,
    borderWidth: 1,
    borderColor: DIALOG_COLORS.border,
  },
  cancelText: {
    fontSize: 12,
    color: DIALOG_COLORS.textMuted,
  },
  primaryBtn: {
    backgroundColor: DIALOG_COLORS.primary,
  },
  dangerBtn: {
    backgroundColor: DIALOG_COLORS.dangerBg,
  },
  confirmText: {
    fontSize: 12,
    color: colors.white,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
})
