import { useEffect, useState } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text, TextInput } from '../../components/AppText.js'
import { PixelCharacter } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import {
  hasProfileChanged,
  MYPAGE_COLORS,
  NICKNAME_MAX_LENGTH,
  validateProfileInput,
} from './mypageMock.js'

/**
 * 내 프로필 및 애칭 수정 모달 (DL-81, 5-3-1).
 * - 내 애칭(최대 8자)을 수정하고 홈·마이페이지 상태에 즉시 반영한다.
 * - 성별(몸)·외형은 DecorScreen, 기념일은 DdayScreen과 자연스럽게 연결한다.
 */
export default function ProfileEditModal({
  visible,
  me,
  email,
  onSave,
  onPressOpenDecor,
  onPressOpenDday,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const initialNickname = me?.name ?? ''
  const currentBodyLabel = me?.character?.parts?.body === 'MALE' ? '남성 캐릭터' : '여성 캐릭터'

  const [nickname, setNickname] = useState(initialNickname)
  const [touched, setTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  useEffect(() => {
    if (!visible) return
    setNickname(me?.name ?? '')
    setTouched(false)
    setSaving(false)
    setSubmitError(null)
  }, [visible, me?.name])

  const validation = validateProfileInput({ nickname })
  const changed = hasProfileChanged({ nickname: initialNickname }, { nickname })
  const canSave = validation.valid && changed && !saving
  const charCount = [...String(nickname ?? '')].length

  const handleSave = async () => {
    setTouched(true)
    if (!validation.valid || saving) return
    if (!changed) {
      onClose?.()
      return
    }
    setSaving(true)
    setSubmitError(null)
    try {
      await onSave?.({ nickname: validation.nickname })
      onClose?.()
    } catch (e) {
      setSubmitError(e?.userMessage || '애칭을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[styles.root, { paddingTop: insets.top }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* 상단 헤더 */}
        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="닫기"
          >
            <Text style={styles.iconBtnText}>✕</Text>
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>프로필 수정</Text>
            <Text style={styles.headerSub}>내 애칭과 기본 정보를 변경해요</Text>
          </View>
          <Pressable
            onPress={handleSave}
            disabled={!canSave}
            hitSlop={8}
            style={({ pressed }) => [
              styles.saveBtn,
              !canSave && styles.saveBtnDisabled,
              pressed && canSave && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="프로필 저장"
          >
            <Text style={[styles.saveBtnText, !canSave && styles.saveBtnTextDisabled]}>
              {saving ? '저장 중...' : '저장'}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 24 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 내 캐릭터 미리보기 + 꾸미기 바로가기 */}
          <View style={styles.previewCard}>
            <View style={styles.avatarFrame}>
              <PixelCharacter
                parts={me?.character?.parts ?? {}}
                colors={me?.character?.colors}
                scale={3}
              />
            </View>
            <View style={styles.previewInfo}>
              <Text style={styles.previewName} numberOfLines={1}>
                {nickname.trim() || '애칭을 입력해 주세요'}
              </Text>
              <Text style={styles.previewMeta}>{currentBodyLabel} · 성별/외형은 꾸미기에서 변경</Text>
              {onPressOpenDecor ? (
                <Pressable
                  onPress={onPressOpenDecor}
                  style={({ pressed }) => [styles.shortcutPill, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="캐릭터 꾸미기로 이동"
                >
                  <Text style={styles.shortcutPillText}>캐릭터 꾸미기 ›</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* 애칭 입력 */}
          <View style={styles.card}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>내 애칭</Text>
              <Text
                style={[
                  styles.counter,
                  charCount > NICKNAME_MAX_LENGTH && styles.counterError,
                ]}
              >
                {charCount}/{NICKNAME_MAX_LENGTH}
              </Text>
            </View>

            <TextInput
              value={nickname}
              onChangeText={(text) => {
                setNickname(text)
                if (!touched) setTouched(true)
              }}
              maxLength={NICKNAME_MAX_LENGTH}
              placeholder="상대방에게 보여질 애칭 (최대 8자)"
              placeholderTextColor={colors.faint}
              returnKeyType="done"
              onSubmitEditing={handleSave}
              style={[
                styles.input,
                touched && !validation.valid && styles.inputError,
              ]}
              accessibilityLabel="내 애칭 입력"
            />

            {touched && !validation.valid ? (
              <Text style={styles.errorText}>{validation.error}</Text>
            ) : submitError ? (
              <Text style={styles.errorText}>{submitError}</Text>
            ) : (
              <Text style={styles.helperText}>
                홈 화면, 문답, 여행 기록에 표시되는 내 이름이에요.
              </Text>
            )}
          </View>

          {/* 계정 정보 & 기념일 바로가기 */}
          <View style={styles.card}>
            <Text style={styles.label}>연결된 정보</Text>

            {email ? (
              <View style={styles.readonlyRow}>
                <Text style={styles.readonlyLabel}>로그인 계정</Text>
                <Text style={styles.readonlyValue} numberOfLines={1}>
                  {email}
                </Text>
              </View>
            ) : null}

            {onPressOpenDday ? (
              <Pressable
                onPress={onPressOpenDday}
                style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="사귄 날짜 및 기념일 변경으로 이동"
              >
                <Text style={styles.linkText}>사귄 날짜 · D-Day 변경</Text>
                <Text style={styles.linkChevron}>›</Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: MYPAGE_COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: MYPAGE_COLORS.border,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: {
    fontSize: 13,
    color: MYPAGE_COLORS.textMuted,
  },
  headerCenter: {
    alignItems: 'center',
    gap: 2,
  },
  headerTitle: {
    fontSize: 15,
    color: colors.text,
  },
  headerSub: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
  },
  saveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: MYPAGE_COLORS.primary,
  },
  saveBtnDisabled: {
    backgroundColor: '#E8E5DD',
  },
  saveBtnText: {
    fontSize: 12,
    color: colors.white,
  },
  saveBtnTextDisabled: {
    color: '#A09B90',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 12,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 14,
  },
  avatarFrame: {
    width: 86,
    height: 102,
    borderRadius: 14,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1.5,
    borderColor: MYPAGE_COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewInfo: {
    flex: 1,
    gap: 6,
  },
  previewName: {
    fontSize: 16,
    color: colors.text,
  },
  previewMeta: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
  },
  shortcutPill: {
    alignSelf: 'flex-start',
    marginTop: 2,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
  },
  shortcutPillText: {
    fontSize: 11,
    color: MYPAGE_COLORS.primaryDark,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 14,
    gap: 9,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 12.5,
    color: colors.text,
  },
  counter: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  counterError: {
    color: MYPAGE_COLORS.danger,
  },
  input: {
    backgroundColor: MYPAGE_COLORS.bg,
    borderRadius: 11,
    borderWidth: 1.2,
    borderColor: MYPAGE_COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
  },
  inputError: {
    borderColor: MYPAGE_COLORS.danger,
  },
  helperText: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  errorText: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.danger,
  },
  readonlyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 6,
  },
  readonlyLabel: {
    fontSize: 11.5,
    color: MYPAGE_COLORS.textMuted,
  },
  readonlyValue: {
    fontSize: 12,
    color: colors.text2,
    flexShrink: 1,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: MYPAGE_COLORS.border,
  },
  linkText: {
    fontSize: 12.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  linkChevron: {
    fontSize: 16,
    color: MYPAGE_COLORS.primaryDark,
  },
  pressed: {
    opacity: 0.78,
  },
})
