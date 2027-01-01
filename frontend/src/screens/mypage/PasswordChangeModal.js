import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { Text, TextInput } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { MYPAGE_COLORS } from './mypageMock.js'

// 백엔드 PasswordRule / MypageAccountService와 동일한 비밀번호 규칙
// 영문 1자 이상 + 숫자 1자 이상, 공백·한글 제외 ASCII 출력 가능 문자 8~64자
const ALLOWED_ASCII_RE = /^[\x21-\x7E]+$/

function evaluateNewPassword(newPassword, currentPassword) {
  const lengthOk = newPassword.length >= 8 && newPassword.length <= 64
  const charsOk = newPassword.length > 0 && ALLOWED_ASCII_RE.test(newPassword)
  const hasLetter = /[A-Za-z]/.test(newPassword)
  const hasNumber = /\d/.test(newPassword)
  const differentFromCurrent = newPassword.length > 0 && newPassword !== currentPassword
  const formatValid = lengthOk && charsOk && hasLetter && hasNumber
  return {
    lengthAndCharsOk: lengthOk && charsOk,
    hasLetter,
    hasNumber,
    differentFromCurrent,
    formatValid,
    allValid: formatValid && differentFromCurrent,
  }
}

function PasswordInputRow({
  value,
  onChangeText,
  placeholder,
  visibleText,
  onToggleVisible,
  editable = true,
  hasError = false,
  isValid = false,
  returnKeyType = 'done',
  onSubmitEditing,
  accessibilityLabel,
}) {
  return (
    <View
      style={[
        styles.inputRow,
        isValid && styles.inputRowValid,
        hasError && styles.inputRowError,
      ]}
    >
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.faint}
        secureTextEntry={!visibleText}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="password"
        editable={editable}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
        style={styles.input}
        accessibilityLabel={accessibilityLabel}
      />
      <Pressable
        onPress={onToggleVisible}
        hitSlop={8}
        style={({ pressed }) => [styles.eyeBtn, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={visibleText ? '비밀번호 숨기기' : '비밀번호 보기'}
      >
        <Text style={styles.eyeBtnText}>{visibleText ? '숨김' : '보기'}</Text>
      </Pressable>
    </View>
  )
}

function CheckItem({ label, ok }) {
  return (
    <View style={styles.checkItem} accessible accessibilityLabel={`${label}, ${ok ? '충족' : '미충족'}`}>
      <Svg
        width={13}
        height={13}
        viewBox="0 0 24 24"
        fill="none"
        stroke={ok ? MYPAGE_COLORS.primary : colors.faint}
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d="M5 12l5 5 9-10" />
      </Svg>
      <Text style={[styles.checkLabel, ok && styles.checkLabelOn]}>{label}</Text>
    </View>
  )
}

/**
 * 마이페이지 이메일 회원 2단계 비밀번호 변경 모달 (DL-121).
 * - 1단계(1 / 2): 현재 비밀번호 입력 → 서버 확인(POST /api/mypage/password/verify)
 * - 2단계(2 / 2): 새 비밀번호 + 새 비밀번호 확인 입력 → 변경 완료(PATCH /api/mypage/password)
 */
export default function PasswordChangeModal({
  visible,
  onVerifyCurrentPassword,
  onChangePassword,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const [step, setStep] = useState(1) // 1 | 2
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)
  const submittingRef = useRef(false)

  useEffect(() => {
    if (!visible) return
    setStep(1)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setShowCurrent(false)
    setShowNew(false)
    setShowConfirm(false)
    setSubmitting(false)
    setErrorMessage(null)
    submittingRef.current = false
  }, [visible])

  const check = evaluateNewPassword(newPassword, currentPassword)
  const hasConfirmTyped = confirmPassword.length > 0
  const confirmMatched = newPassword.length > 0 && confirmPassword === newPassword
  const canVerify = currentPassword.length > 0 && !submitting
  const canSave = check.allValid && confirmMatched && !submitting

  const handleBack = () => {
    if (submittingRef.current) return
    if (step === 2) {
      setStep(1)
      setErrorMessage(null)
      return
    }
    onClose?.()
  }

  const handleVerifyStep = async () => {
    if (!canVerify || submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setErrorMessage(null)
    try {
      await onVerifyCurrentPassword?.(currentPassword)
      setStep(2)
      setNewPassword('')
      setConfirmPassword('')
      setShowNew(false)
      setShowConfirm(false)
    } catch (e) {
      setErrorMessage(e?.userMessage || '현재 비밀번호를 확인하지 못했어요.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const handleSubmitNewPassword = async () => {
    if (!canSave || submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setErrorMessage(null)
    try {
      await onChangePassword?.({ currentPassword, newPassword })
    } catch (e) {
      setErrorMessage(e?.userMessage || '비밀번호를 변경하지 못했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleBack}
    >
      <KeyboardAvoidingView
        style={[styles.root, { paddingTop: insets.top }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* 상단 헤더 */}
        <View style={styles.header}>
          <Pressable
            onPress={handleBack}
            disabled={submitting}
            hitSlop={10}
            style={({ pressed }) => [styles.iconBtn, pressed && !submitting && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={step === 2 ? '이전 단계로' : '닫기'}
          >
            <Text style={styles.iconBtnText}>{step === 2 ? '‹' : '✕'}</Text>
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>비밀번호 변경</Text>
            <Text style={styles.headerSub}>
              {step === 1 ? '현재 비밀번호를 먼저 확인해요' : '새롭게 사용할 비밀번호를 입력해 주세요'}
            </Text>
          </View>

          <View style={styles.stepPill}>
            <Text style={styles.stepPillText}>{step} / 2</Text>
          </View>
        </View>

        {/* 1단계: 현재 비밀번호 확인 */}
        {step === 1 ? (
          <>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.guideCard}>
                <Text style={styles.guideTitle}>현재 비밀번호를 입력해 주세요</Text>
                <Text style={styles.guideSub}>
                  소중한 계정 보호를 위해 현재 비밀번호가 맞는지{'\n'}
                  먼저 확인한 뒤 변경할 수 있어요.
                </Text>
              </View>

              <View style={styles.card}>
                <Text style={styles.fieldLabel}>현재 비밀번호</Text>
                <PasswordInputRow
                  value={currentPassword}
                  onChangeText={(text) => {
                    setCurrentPassword(text)
                    if (errorMessage) setErrorMessage(null)
                  }}
                  placeholder="현재 비밀번호 입력"
                  visibleText={showCurrent}
                  onToggleVisible={() => setShowCurrent((prev) => !prev)}
                  editable={!submitting}
                  hasError={Boolean(errorMessage)}
                  returnKeyType="done"
                  onSubmitEditing={handleVerifyStep}
                  accessibilityLabel="현재 비밀번호 입력"
                />
                {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
              </View>
            </ScrollView>

            <View style={[styles.footerRow, { paddingBottom: Math.max(insets.bottom, 14) + 8 }]}>
              <Pressable
                onPress={onClose}
                disabled={submitting}
                style={({ pressed }) => [styles.secondaryBtn, pressed && !submitting && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="취소"
              >
                <Text style={styles.secondaryBtnText}>취소</Text>
              </Pressable>
              <Pressable
                onPress={handleVerifyStep}
                disabled={!canVerify}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  !canVerify && styles.primaryBtnDisabled,
                  pressed && canVerify && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canVerify, busy: submitting }}
                accessibilityLabel="다음 단계로"
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={[styles.primaryBtnText, !canVerify && styles.primaryBtnTextDisabled]}>
                    다음 ›
                  </Text>
                )}
              </Pressable>
            </View>
          </>
        ) : (
          /* 2단계: 새 비밀번호 + 새 비밀번호 확인 */
          <>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.guideCard}>
                <Text style={styles.guideTitle}>새 비밀번호를 설정해 주세요</Text>
                <Text style={styles.guideSub}>
                  영문과 숫자를 섞어 8~64자로 입력해 주세요. 공백과 한글은 사용할 수 없어요.
                </Text>
              </View>

              <View style={styles.card}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>새 비밀번호</Text>
                  <PasswordInputRow
                    value={newPassword}
                    onChangeText={(text) => {
                      setNewPassword(text)
                      if (errorMessage) setErrorMessage(null)
                    }}
                    placeholder="영문 + 숫자 조합 8자 이상"
                    visibleText={showNew}
                    onToggleVisible={() => setShowNew((prev) => !prev)}
                    editable={!submitting}
                    isValid={check.allValid}
                    hasError={newPassword.length > 0 && !check.differentFromCurrent}
                    returnKeyType="next"
                    accessibilityLabel="새 비밀번호 입력"
                  />
                  <View style={styles.checkGrid}>
                    <CheckItem label="8~64자 · 영문/숫자만" ok={check.lengthAndCharsOk} />
                    <CheckItem label="영문 포함" ok={check.hasLetter} />
                    <CheckItem label="숫자 포함" ok={check.hasNumber} />
                    <CheckItem label="현재 비번과 다름" ok={check.differentFromCurrent} />
                  </View>
                </View>

                <View style={styles.fieldDivider} />

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>새 비밀번호 확인</Text>
                  <PasswordInputRow
                    value={confirmPassword}
                    onChangeText={(text) => {
                      setConfirmPassword(text)
                      if (errorMessage) setErrorMessage(null)
                    }}
                    placeholder="새 비밀번호 한 번 더 입력"
                    visibleText={showConfirm}
                    onToggleVisible={() => setShowConfirm((prev) => !prev)}
                    editable={!submitting}
                    isValid={confirmMatched}
                    hasError={hasConfirmTyped && !confirmMatched}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmitNewPassword}
                    accessibilityLabel="새 비밀번호 확인 입력"
                  />
                  {confirmMatched ? (
                    <Text style={styles.okText}>✓ 새 비밀번호가 일치해요</Text>
                  ) : hasConfirmTyped ? (
                    <Text style={styles.errorText}>새 비밀번호가 일치하지 않아요</Text>
                  ) : null}
                </View>

                {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
              </View>
            </ScrollView>

            <View style={[styles.footerRow, { paddingBottom: Math.max(insets.bottom, 14) + 8 }]}>
              <Pressable
                onPress={handleBack}
                disabled={submitting}
                style={({ pressed }) => [styles.secondaryBtn, pressed && !submitting && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="이전으로"
              >
                <Text style={styles.secondaryBtnText}>이전으로</Text>
              </Pressable>
              <Pressable
                onPress={handleSubmitNewPassword}
                disabled={!canSave}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  !canSave && styles.primaryBtnDisabled,
                  pressed && canSave && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canSave, busy: submitting }}
                accessibilityLabel="비밀번호 변경 완료"
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={[styles.primaryBtnText, !canSave && styles.primaryBtnTextDisabled]}>
                    비밀번호 변경
                  </Text>
                )}
              </Pressable>
            </View>
          </>
        )}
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
    fontSize: 16,
    color: MYPAGE_COLORS.textMuted,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 2,
  },
  headerTitle: {
    fontSize: 14.5,
    color: colors.text,
  },
  headerSub: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
  },
  stepPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
  },
  stepPillText: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 12,
  },
  guideCard: {
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
    padding: 14,
    gap: 5,
  },
  guideTitle: {
    fontSize: 14,
    color: MYPAGE_COLORS.primaryDark,
  },
  guideSub: {
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.text2,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 14,
    gap: 10,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: MYPAGE_COLORS.border,
    marginVertical: 2,
  },
  fieldLabel: {
    fontSize: 12,
    color: colors.text,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: MYPAGE_COLORS.bg,
    borderRadius: 11,
    borderWidth: 1.3,
    borderColor: MYPAGE_COLORS.border,
    paddingLeft: 12,
    paddingRight: 8,
  },
  inputRowValid: {
    borderColor: MYPAGE_COLORS.primary,
    backgroundColor: MYPAGE_COLORS.primarySoft,
  },
  inputRowError: {
    borderColor: MYPAGE_COLORS.danger,
  },
  input: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 13.5,
    color: colors.text,
  },
  eyeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
  },
  eyeBtnText: {
    fontSize: 10,
    color: colors.text2,
  },
  checkGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 7,
    paddingTop: 2,
  },
  checkItem: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  checkLabel: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  checkLabelOn: {
    color: MYPAGE_COLORS.primaryDark,
  },
  okText: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  errorText: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.danger,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: MYPAGE_COLORS.border,
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 12.5,
    color: colors.text2,
  },
  primaryBtn: {
    flex: 1.8,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: MYPAGE_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnDisabled: {
    backgroundColor: '#E8E5DD',
  },
  primaryBtnText: {
    fontSize: 12.5,
    color: colors.white,
  },
  primaryBtnTextDisabled: {
    color: '#A09B90',
  },
  pressed: {
    opacity: 0.78,
  },
})
