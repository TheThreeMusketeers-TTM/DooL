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
import { PixelPet } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { ddayCount } from '../../utils/dday.js'
import {
  canConfirmWithdraw,
  MYPAGE_COLORS,
  WITHDRAW_CHECKS,
  WITHDRAW_CONFIRM_PHRASE,
  WITHDRAW_DELETED_ITEMS,
} from './mypageMock.js'

const INITIAL_CHECKS = Object.fromEntries(WITHDRAW_CHECKS.map((item) => [item.key, false]))

/**
 * 커플 연결 해제 및 회원 탈퇴 2단계 확인 모달 (DL-83, 5-3-5).
 * - 정책: 커플 연결 해제 = 누른 사람의 회원 탈퇴. 커플 공동 데이터는 삭제되며,
 *         상대방 계정은 삭제되지 않고 미연결 상태(초대 코드 대기)로 전환된다.
 * - 1단계(1/2): 함께한 추억 요약 + 삭제 범위 및 상대방 처리 안내
 * - 2단계(2/2): 필수 동의 체크박스 + '탈퇴합니다' 직접 입력 후 최종 진행
 */
export default function AccountWithdrawModal({
  visible,
  me,
  partner,
  pet,
  startedOn,
  completedQnaCount = 0,
  coins = 0,
  onCompleteWithdraw,
  onFinishWithdraw,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const [step, setStep] = useState(1) // 1 | 2 | 'done'
  const [checkedMap, setCheckedMap] = useState(INITIAL_CHECKS)
  const [confirmText, setConfirmText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  useEffect(() => {
    if (!visible) return
    setStep(1)
    setCheckedMap(INITIAL_CHECKS)
    setConfirmText('')
    setSubmitting(false)
    setSubmitError(null)
  }, [visible])

  const partnerName = partner?.name || '연인'
  const myName = me?.name || '나'
  const days = startedOn ? ddayCount(startedOn) : null
  const { ok, phraseMatched } = canConfirmWithdraw({ checkedMap, confirmText })
  const canSubmit = ok && !submitting
  const hasTyped = confirmText.trim().length > 0

  const handleToggleCheck = (key) => {
    setCheckedMap((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleFinishDone = () => {
    if (onFinishWithdraw) {
      onFinishWithdraw()
      return
    }
    onClose?.()
  }

  const handleBack = () => {
    if (step === 'done') {
      handleFinishDone()
      return
    }
    if (step === 2) {
      setStep(1)
      return
    }
    onClose?.()
  }

  const handleConfirmWithdraw = async () => {
    if (!canSubmit) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      await onCompleteWithdraw?.(confirmText.trim())
      setStep('done')
    } catch (e) {
      setSubmitError(e?.userMessage || '탈퇴 처리를 완료하지 못했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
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
          {step === 'done' ? (
            <View style={styles.headerSpacer} />
          ) : (
            <Pressable
              onPress={handleBack}
              hitSlop={10}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={step === 2 ? '이전 단계로' : '닫기'}
            >
              <Text style={styles.iconBtnText}>{step === 2 ? '‹' : '✕'}</Text>
            </Pressable>
          )}

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>커플 연결 해제 · 회원 탈퇴</Text>
            <Text style={styles.headerSub}>
              {step === 1
                ? '떠나기 전에 내용을 꼭 확인해 주세요'
                : step === 2
                  ? '마지막으로 한 번 더 확인해 주세요'
                  : '처리가 완료되었어요'}
            </Text>
          </View>

          {step === 'done' ? (
            <View style={styles.headerSpacer} />
          ) : (
            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>{step} / 2</Text>
            </View>
          )}
        </View>

        {/* 1단계: 추억 요약 및 삭제·해제 안내 */}
        {step === 1 ? (
          <>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
            >
              {/* 함께한 추억 요약 카드 */}
              <View style={styles.memoryCard}>
                <View style={styles.petFrame}>
                  <PixelPet
                    pet={pet?.kind ?? 'HAM'}
                    level={pet?.level ?? 2}
                    accessory={pet?.accessory ?? null}
                    scale={3}
                  />
                </View>
                <Text style={styles.memoryHeadline}>
                  {partnerName}님과 함께한 시간,{'\n'}정말 떠나보낼까요?
                </Text>
                <Text style={styles.memoryCaption}>
                  연결을 해제하면 {myName}님의 계정도 함께 탈퇴돼요.
                </Text>

                <View style={styles.statRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>함께한 날</Text>
                    <Text style={styles.statValue}>{days ? `D+${days}` : '기록 중'}</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>우리 펫</Text>
                    <Text style={styles.statValue} numberOfLines={1}>
                      {pet?.name || '우리 펫'} Lv.{pet?.level ?? 1}
                    </Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>쌓인 문답</Text>
                    <Text style={styles.statValue}>{completedQnaCount}개</Text>
                  </View>
                </View>
              </View>

              {/* 삭제되는 항목 안내 */}
              <View style={styles.dangerInfoCard}>
                <View style={styles.badgeRow}>
                  <View style={styles.dangerBadge}>
                    <Text style={styles.dangerBadgeText}>복구 불가</Text>
                  </View>
                  <Text style={styles.cardTitleDanger}>삭제되는 기록을 확인해 주세요</Text>
                </View>
                <View style={styles.bulletList}>
                  {WITHDRAW_DELETED_ITEMS.map((text) => (
                    <View key={text} style={styles.bulletRow}>
                      <Text style={styles.bulletDot}>•</Text>
                      <Text style={styles.bulletText}>{text}</Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.coinNotice}>
                  현재 보유 중인 {coins.toLocaleString()} 코인과 아이템도 함께 소멸되며 복구할 수 없어요.
                </Text>
              </View>

              {/* 상대방 계정 처리 안내 */}
              <View style={styles.policyCard}>
                <Text style={styles.cardTitle}>{partnerName}님의 계정은 어떻게 되나요?</Text>
                <Text style={styles.policyText}>
                  • <Text style={styles.policyStrong}>내 계정({myName})만 즉시 탈퇴</Text>되고 커플 연결이 해제돼요.
                </Text>
                <Text style={styles.policyText}>
                  • <Text style={styles.policyStrong}>{partnerName}님의 계정은 삭제되지 않고</Text> 커플 미연결 상태로 전환돼요.
                </Text>
              </View>
            </ScrollView>

            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) + 8 }]}>
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [styles.stayBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="조금 더 생각해 볼게요"
              >
                <Text style={styles.stayBtnText}>조금 더 생각해 볼게요</Text>
              </Pressable>
              <Pressable
                onPress={() => setStep(2)}
                style={({ pressed }) => [styles.continueDangerBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="그래도 계속할게요"
              >
                <Text style={styles.continueDangerBtnText}>그래도 계속할게요 ›</Text>
              </Pressable>
            </View>
          </>
        ) : null}

        {/* 2단계: 필수 동의 + '탈퇴합니다' 직접 입력 */}
        {step === 2 ? (
          <>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.stepTwoBanner}>
                <Text style={styles.stepTwoTitle}>정말로 연결을 해제하고 탈퇴할까요?</Text>
                <Text style={styles.stepTwoSub}>
                  실수로 탈퇴하는 일을 막기 위해 아래 동의와 확인 문구 입력을 받고 있어요.
                </Text>
              </View>

              {/* 필수 동의 체크박스 */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>필수 확인 사항</Text>
                <View style={styles.checkList}>
                  {WITHDRAW_CHECKS.map((item) => {
                    const checked = Boolean(checkedMap[item.key])
                    return (
                      <Pressable
                        key={item.key}
                        onPress={() => handleToggleCheck(item.key)}
                        style={({ pressed }) => [
                          styles.checkRow,
                          checked && styles.checkRowChecked,
                          pressed && styles.pressed,
                        ]}
                        accessibilityRole="checkbox"
                        accessibilityLabel={item.label}
                        accessibilityState={{ checked }}
                      >
                        <View style={[styles.checkBox, checked && styles.checkBoxChecked]}>
                          {checked ? <Text style={styles.checkMark}>✓</Text> : null}
                        </View>
                        <Text style={[styles.checkLabel, checked && styles.checkLabelChecked]}>
                          {item.label}
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>
              </View>

              {/* '탈퇴합니다' 직접 입력 */}
              <View style={styles.card}>
                <View style={styles.phraseHeader}>
                  <Text style={styles.cardTitle}>확인 문구 직접 입력</Text>
                  <View style={styles.phrasePill}>
                    <Text style={styles.phrasePillText}>{WITHDRAW_CONFIRM_PHRASE}</Text>
                  </View>
                </View>
                <Text style={styles.phraseHelper}>
                  아래 입력란에 "{WITHDRAW_CONFIRM_PHRASE}"를 그대로 입력해 주세요.
                </Text>

                <TextInput
                  value={confirmText}
                  onChangeText={setConfirmText}
                  placeholder={WITHDRAW_CONFIRM_PHRASE}
                  placeholderTextColor={colors.faint}
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={handleConfirmWithdraw}
                  style={[
                    styles.phraseInput,
                    phraseMatched && styles.phraseInputMatched,
                    hasTyped && !phraseMatched && styles.phraseInputMismatch,
                  ]}
                  accessibilityLabel="탈퇴 확인 문구 입력"
                />

                {phraseMatched ? (
                  <Text style={styles.matchOkText}>✓ 확인 문구가 일치해요</Text>
                ) : hasTyped ? (
                  <Text style={styles.matchErrorText}>
                    "{WITHDRAW_CONFIRM_PHRASE}"를 정확히 입력해 주세요.
                  </Text>
                ) : null}
                {submitError ? <Text style={styles.matchErrorText}>{submitError}</Text> : null}
              </View>
            </ScrollView>

            <View style={[styles.footerRow, { paddingBottom: Math.max(insets.bottom, 14) + 8 }]}>
              <Pressable
                onPress={() => setStep(1)}
                disabled={submitting}
                style={({ pressed }) => [styles.prevBtn, pressed && !submitting && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="이전으로"
              >
                <Text style={styles.prevBtnText}>이전으로</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmWithdraw}
                disabled={!canSubmit}
                style={({ pressed }) => [
                  styles.finalWithdrawBtn,
                  !canSubmit && styles.finalWithdrawBtnDisabled,
                  pressed && canSubmit && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="연결 해제 및 탈퇴하기"
              >
                <Text
                  style={[
                    styles.finalWithdrawBtnText,
                    !canSubmit && styles.finalWithdrawBtnTextDisabled,
                  ]}
                >
                  {submitting ? '처리 중...' : '연결 해제 및 탈퇴하기'}
                </Text>
              </Pressable>
            </View>
          </>
        ) : null}

        {/* 완료 안내 → 로그인 · 회원가입(온보딩 시작) 화면으로 이동 */}
        {step === 'done' ? (
          <View style={styles.doneWrap}>
            <View style={styles.doneCard}>
              <View style={styles.doneBadge}>
                <Text style={styles.doneBadgeText}>완료</Text>
              </View>
              <Text style={styles.doneTitle}>
                커플 연결 해제와{'\n'}회원 탈퇴가 완료되었어요
              </Text>
              <Text style={styles.doneDesc}>
                그동안 DooL과 함께해 주셔서 감사했어요.{'\n'}
                {partnerName}님의 계정은 미연결 상태로 전환돼요.
              </Text>
              <Pressable
                onPress={handleFinishDone}
                style={({ pressed }) => [styles.doneBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="로그인 · 회원가입으로 이동"
              >
                <Text style={styles.doneBtnText}>로그인 · 회원가입으로 이동</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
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
  headerSpacer: {
    width: 34,
  },
  headerCenter: {
    alignItems: 'center',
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
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#F3C7C7',
  },
  stepPillText: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.danger,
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
  memoryCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  petFrame: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1.5,
    borderColor: MYPAGE_COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  memoryHeadline: {
    fontSize: 16,
    lineHeight: 23,
    color: colors.text,
    textAlign: 'center',
  },
  memoryCaption: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
    textAlign: 'center',
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 6,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: MYPAGE_COLORS.border,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: MYPAGE_COLORS.border,
  },
  statLabel: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
  },
  statValue: {
    fontSize: 12,
    color: colors.text,
  },
  dangerInfoCard: {
    backgroundColor: '#FFF7F7',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3C7C7',
    padding: 14,
    gap: 9,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dangerBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    backgroundColor: MYPAGE_COLORS.danger,
  },
  dangerBadgeText: {
    fontSize: 9.5,
    color: colors.white,
  },
  cardTitleDanger: {
    fontSize: 12.5,
    color: '#A62D2D',
  },
  bulletList: {
    gap: 5,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  bulletDot: {
    fontSize: 12,
    lineHeight: 17,
    color: MYPAGE_COLORS.danger,
  },
  bulletText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 17,
    color: '#6E2B2B',
  },
  coinNotice: {
    fontSize: 10.5,
    lineHeight: 16,
    color: '#9C4242',
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#F3C7C7',
  },
  policyCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 14,
    gap: 7,
  },
  cardTitle: {
    fontSize: 12.5,
    color: colors.text,
  },
  policyText: {
    fontSize: 11.5,
    lineHeight: 18,
    color: colors.text2,
  },
  policyStrong: {
    color: colors.text,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: MYPAGE_COLORS.border,
    gap: 8,
  },
  stayBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: MYPAGE_COLORS.primary,
    alignItems: 'center',
  },
  stayBtnText: {
    fontSize: 13,
    color: colors.white,
  },
  continueDangerBtn: {
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#FFF7F7',
    borderWidth: 1,
    borderColor: '#F3C7C7',
    alignItems: 'center',
  },
  continueDangerBtnText: {
    fontSize: 12,
    color: MYPAGE_COLORS.danger,
  },
  stepTwoBanner: {
    backgroundColor: '#FFF7F7',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3C7C7',
    padding: 14,
    gap: 5,
  },
  stepTwoTitle: {
    fontSize: 14,
    color: '#A62D2D',
  },
  stepTwoSub: {
    fontSize: 11,
    lineHeight: 17,
    color: '#7C3E3E',
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 14,
    gap: 10,
  },
  checkList: {
    gap: 8,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
  },
  checkRowChecked: {
    backgroundColor: '#FFF7F7',
    borderColor: '#E99B9B',
  },
  checkBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#C9C4B8',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkBoxChecked: {
    backgroundColor: MYPAGE_COLORS.danger,
    borderColor: MYPAGE_COLORS.danger,
  },
  checkMark: {
    fontSize: 12,
    color: colors.white,
  },
  checkLabel: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.text2,
  },
  checkLabelChecked: {
    color: colors.text,
  },
  phraseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  phrasePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#F3C7C7',
  },
  phrasePillText: {
    fontSize: 11,
    color: MYPAGE_COLORS.danger,
  },
  phraseHelper: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
  },
  phraseInput: {
    backgroundColor: MYPAGE_COLORS.bg,
    borderRadius: 11,
    borderWidth: 1.3,
    borderColor: MYPAGE_COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.text,
  },
  phraseInputMatched: {
    borderColor: MYPAGE_COLORS.primary,
    backgroundColor: MYPAGE_COLORS.primarySoft,
  },
  phraseInputMismatch: {
    borderColor: MYPAGE_COLORS.danger,
  },
  matchOkText: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  matchErrorText: {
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
  prevBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
  },
  prevBtnText: {
    fontSize: 12.5,
    color: colors.text2,
  },
  finalWithdrawBtn: {
    flex: 1.8,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: MYPAGE_COLORS.danger,
    alignItems: 'center',
  },
  finalWithdrawBtnDisabled: {
    backgroundColor: '#E8E5DD',
  },
  finalWithdrawBtnText: {
    fontSize: 12.5,
    color: colors.white,
  },
  finalWithdrawBtnTextDisabled: {
    color: '#A09B90',
  },
  doneWrap: {
    flex: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneCard: {
    width: '100%',
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  doneBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
  },
  doneBadgeText: {
    fontSize: 11,
    color: MYPAGE_COLORS.primaryDark,
  },
  doneTitle: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.text,
    textAlign: 'center',
  },
  doneDesc: {
    fontSize: 12,
    lineHeight: 19,
    color: MYPAGE_COLORS.textMuted,
    textAlign: 'center',
  },
  doneBtn: {
    width: '100%',
    marginTop: 6,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: MYPAGE_COLORS.primary,
    alignItems: 'center',
  },
  doneBtnText: {
    fontSize: 13,
    color: colors.white,
  },
  pressed: {
    opacity: 0.78,
  },
})
