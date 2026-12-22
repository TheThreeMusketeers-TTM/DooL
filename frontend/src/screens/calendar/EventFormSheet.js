import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text, TextInput } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { EVENT_MEMO_MAX, EVENT_TITLE_MAX, canEditCalendarEvent, formatEventRange, validateEventInput } from '../../utils/calendar.js'
import { formatDate, fromLocalDate, toLocalDate } from '../../utils/dday.js'
import { CALENDAR_CATEGORIES, CALENDAR_COLORS, getCategoryMeta } from './calendarMock.js'

const CATEGORY_LIST = Object.values(CALENDAR_CATEGORIES)

/**
 * 일정 등록·수정 바텀 시트 (DL-56, DL-58).
 * - initialEvent가 없으면 등록 모드, 있으면 수정 모드로 동작하며 기존 값을 초기값으로 채운다.
 * - 수정 모드(읽기 전용 제외)에서는 삭제 버튼이 노출되며, 반드시 확인 Alert를 거친 뒤 삭제한다.
 * - 필수 입력값(제목, 날짜) 미충족 시 저장 버튼을 비활성화하고, 처리 중 중복 클릭을 차단한다.
 */
export default function EventFormSheet({
  visible,
  initialDate,
  initialEvent = null,
  onCancel,
  onSubmit,
  onDelete,
}) {
  const insets = useSafeAreaInsets()
  const [title, setTitle] = useState('')
  const [eventDate, setEventDate] = useState(initialDate)
  const [useRange, setUseRange] = useState(false)
  const [endDate, setEndDate] = useState(initialDate)
  const [category, setCategory] = useState('DATE')
  const [memo, setMemo] = useState('')
  const [iosPicker, setIosPicker] = useState(null) // 'start' | 'end' | null
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  // 시트가 열릴 때마다 선택된 날짜(또는 수정할 일정)로 폼을 초기화한다.
  useEffect(() => {
    if (!visible) return
    if (initialEvent) {
      const hasRange = Boolean(initialEvent.endDate && initialEvent.endDate > initialEvent.eventDate)
      const preset = CALENDAR_CATEGORIES[initialEvent.category] ?? CALENDAR_CATEGORIES.DATE
      setTitle(initialEvent.title ?? '')
      setEventDate(initialEvent.eventDate)
      setUseRange(hasRange)
      setEndDate(hasRange ? initialEvent.endDate : initialEvent.eventDate)
      setCategory(preset.key)
      setMemo(initialEvent.memo ?? '')
    } else {
      setTitle('')
      setEventDate(initialDate)
      setUseRange(false)
      setEndDate(initialDate)
      setCategory('DATE')
      setMemo('')
    }
    setIosPicker(null)
    setSubmitting(false)
    submittingRef.current = false
  }, [visible, initialDate, initialEvent])

  if (!visible) return null

  const effectiveEndDate = useRange ? endDate : null
  const validation = validateEventInput({ title, eventDate, endDate: effectiveEndDate })
  const isEditMode = Boolean(initialEvent)
  const isReadOnly = Boolean(isEditMode && !canEditCalendarEvent(initialEvent))
  const isPartnerSharedEvent = Boolean(isEditMode && initialEvent?.creatorId && initialEvent.creatorId !== 'me')
  const availableCategories = isPartnerSharedEvent
    ? CATEGORY_LIST.filter((item) => item.key !== 'PERSONAL')
    : CATEGORY_LIST
  const isAutoAnniv = Boolean(initialEvent?.isAutoAnniversary || initialEvent?.readOnly)
  const canDelete = Boolean(isEditMode && !isReadOnly && onDelete)
  const selectedCategoryMeta = getCategoryMeta(
    category,
    isReadOnly ? initialEvent?.colorCode : null,
    initialEvent?.creatorId ?? 'me',
  )
  const colorCode = selectedCategoryMeta.color
  const readOnlyRange = initialEvent ? formatEventRange(initialEvent.eventDate, initialEvent.endDate) : null
  const sheetHeading = isReadOnly ? '일정 상세' : isEditMode ? '일정 수정' : '새 일정 추가'

  const handleToggleRange = () => {
    setIosPicker(null)
    setUseRange((prev) => {
      const next = !prev
      if (next && (!endDate || endDate < eventDate)) {
        setEndDate(eventDate)
      }
      return next
    })
  }

  const applyStartDate = (nextDate) => {
    setEventDate(nextDate)
    if (useRange && endDate < nextDate) {
      setEndDate(nextDate)
    }
  }

  const openDatePicker = (target) => {
    const currentValue = target === 'start' ? eventDate : endDate
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: toLocalDate(currentValue),
        minimumDate: target === 'end' ? toLocalDate(eventDate) : undefined,
        onChange: (event, value) => {
          if (event.type !== 'set' || !value) return
          const picked = fromLocalDate(value)
          if (target === 'start') applyStartDate(picked)
          else setEndDate(picked)
        },
      })
    } else {
      setIosPicker((cur) => (cur === target ? null : target))
    }
  }

  const handleSave = async () => {
    if (!validation.valid || submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    try {
      await onSubmit({
        title: title.trim(),
        eventDate,
        endDate: useRange && endDate > eventDate ? endDate : null,
        category,
        colorCode,
        memo: memo.trim() || null,
      })
    } catch {
      Alert.alert('저장하지 못했어요', '잠시 후 다시 시도해 주세요.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const runDelete = async () => {
    if (!canDelete || submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    try {
      await onDelete(initialEvent)
    } catch {
      Alert.alert('삭제하지 못했어요', '잠시 후 다시 시도해 주세요.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const handlePressDelete = () => {
    if (!canDelete || submittingRef.current) return
    Alert.alert(
      '일정을 삭제할까요?',
      `"${initialEvent.title}" 일정을 삭제하면 되돌릴 수 없어요.`,
      [
        { text: '취소', style: 'cancel' },
        { text: '삭제', style: 'destructive', onPress: runDelete },
      ],
    )
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={submitting ? undefined : onCancel}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={submitting ? undefined : onCancel}
          accessibilityLabel="일정 등록 닫기"
        />

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.headerColorDot, { backgroundColor: colorCode }]} />
              <Text style={styles.sheetTitle}>{sheetHeading}</Text>
            </View>
            <Pressable
              onPress={onCancel}
              disabled={submitting}
              hitSlop={10}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="닫기"
            >
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          {isReadOnly ? (
            <>
              <ScrollView
                style={styles.formScroll}
                contentContainerStyle={styles.readOnlyContent}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.readOnlyBadgeRow}>
                  <View style={[styles.readOnlyCategoryChip, { backgroundColor: selectedCategoryMeta.softBg }]}>
                    <View style={[styles.categoryDot, { backgroundColor: colorCode }]} />
                    <Text style={[styles.categoryChipText, { color: selectedCategoryMeta.textColor }]}>
                      {isAutoAnniv ? '♥ 기념일' : selectedCategoryMeta.label}
                    </Text>
                  </View>
                  {isAutoAnniv ? (
                    <View style={styles.readOnlyTag}>
                      <Text style={styles.readOnlyTagText}>자동 기념일</Text>
                    </View>
                  ) : initialEvent?.creatorName ? (
                    <Text style={styles.readOnlyCreator}>{initialEvent.creatorName}님의 일정</Text>
                  ) : null}
                </View>

                <Text style={styles.readOnlyTitle}>{initialEvent.title}</Text>

                <View style={styles.readOnlyRow}>
                  <Text style={styles.readOnlyLabel}>날짜</Text>
                  <Text style={styles.readOnlyValue}>
                    {readOnlyRange ? readOnlyRange : formatDate(initialEvent.eventDate)}
                  </Text>
                </View>

                <View style={styles.readOnlyRow}>
                  <Text style={styles.readOnlyLabel}>메모</Text>
                  <Text style={[styles.readOnlyValue, !initialEvent.memo && styles.readOnlyEmpty]}>
                    {initialEvent.memo || '등록된 메모가 없어요.'}
                  </Text>
                </View>

                <View style={styles.readOnlyNotice}>
                  <Text style={styles.readOnlyNoticeText}>
                    {isAutoAnniv
                      ? '사귄 날짜를 기준으로 자동 계산된 기념일은 수정·삭제할 수 없어요.'
                      : `${initialEvent?.creatorName || '상대방'}님의 개인 일정은 내용 확인만 가능해요.`}
                  </Text>
                </View>
              </ScrollView>

              <View style={styles.footer}>
                <Pressable
                  onPress={onCancel}
                  style={({ pressed }) => [styles.footerBtn, styles.saveBtn, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="닫기"
                >
                  <Text style={styles.saveBtnText}>닫기</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <ScrollView
                style={styles.formScroll}
                contentContainerStyle={styles.formContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
            {/* 일정 제목 */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.fieldLabel}>일정 제목 *</Text>
                <Text style={styles.counterText}>
                  {title.trim().length}/{EVENT_TITLE_MAX}
                </Text>
              </View>
              <TextInput
                value={title}
                onChangeText={setTitle}
                maxLength={EVENT_TITLE_MAX}
                placeholder="예: 성수동 카페 데이트"
                placeholderTextColor={colors.faint}
                returnKeyType="done"
                editable={!submitting}
                style={[styles.input, title.trim().length > 0 && styles.inputFilled]}
                accessibilityLabel="일정 제목"
              />
              {!validation.valid && validation.field === 'title' ? (
                <Text style={styles.hintText}>필수 입력 항목이에요. 제목을 입력하면 저장할 수 있어요.</Text>
              ) : null}
            </View>

            {/* 날짜 선택 */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.fieldLabel}>날짜 *</Text>
                <Pressable
                  onPress={handleToggleRange}
                  disabled={submitting}
                  hitSlop={6}
                  style={[styles.rangeToggle, useRange && styles.rangeToggleOn]}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: useRange }}
                  accessibilityLabel="여러 날 일정 설정"
                >
                  <View style={[styles.rangeCheck, useRange && styles.rangeCheckOn]}>
                    {useRange && <Text style={styles.rangeCheckMark}>✓</Text>}
                  </View>
                  <Text style={[styles.rangeToggleText, useRange && styles.rangeToggleTextOn]}>여러 날 일정</Text>
                </Pressable>
              </View>

              <Pressable
                onPress={() => openDatePicker('start')}
                disabled={submitting}
                style={styles.dateButton}
                accessibilityRole="button"
                accessibilityLabel={`시작 날짜 ${formatDate(eventDate)}`}
              >
                <Text style={styles.dateBadge}>{useRange ? '시작' : '날짜'}</Text>
                <Text style={styles.dateValue}>{formatDate(eventDate)}</Text>
                <Text style={styles.dateAction}>{iosPicker === 'start' ? '닫기' : '변경'}</Text>
              </Pressable>

              {Platform.OS === 'ios' && iosPicker === 'start' && (
                <DateTimePicker
                  value={toLocalDate(eventDate)}
                  mode="date"
                  display="inline"
                  locale="ko-KR"
                  themeVariant="light"
                  accentColor={CALENDAR_COLORS.primary}
                  onChange={(_, value) => value && applyStartDate(fromLocalDate(value))}
                />
              )}

              {useRange && (
                <>
                  <Pressable
                    onPress={() => openDatePicker('end')}
                    disabled={submitting}
                    style={[styles.dateButton, styles.endDateButton]}
                    accessibilityRole="button"
                    accessibilityLabel={`종료 날짜 ${formatDate(endDate)}`}
                  >
                    <Text style={styles.dateBadge}>종료</Text>
                    <Text style={styles.dateValue}>{formatDate(endDate)}</Text>
                    <Text style={styles.dateAction}>{iosPicker === 'end' ? '닫기' : '변경'}</Text>
                  </Pressable>

                  {Platform.OS === 'ios' && iosPicker === 'end' && (
                    <DateTimePicker
                      value={toLocalDate(endDate)}
                      minimumDate={toLocalDate(eventDate)}
                      mode="date"
                      display="inline"
                      locale="ko-KR"
                      themeVariant="light"
                      accentColor={CALENDAR_COLORS.primary}
                      onChange={(_, value) => value && setEndDate(fromLocalDate(value))}
                    />
                  )}
                </>
              )}

              {!validation.valid && (validation.field === 'eventDate' || validation.field === 'endDate') ? (
                <Text style={styles.errorText}>{validation.message}</Text>
              ) : null}
            </View>

            {/* 카테고리 태그 (선택 시 해당 색상 자동 적용) */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>카테고리</Text>
              <View style={styles.categoryWrap}>
                {availableCategories.map((item) => {
                  const active = item.key === category
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => setCategory(item.key)}
                      disabled={submitting}
                      style={[
                        styles.categoryChip,
                        active && { backgroundColor: item.softBg, borderColor: item.color },
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`카테고리 ${item.label}`}
                    >
                      <View style={[styles.categoryDot, { backgroundColor: item.color }]} />
                      <Text style={[styles.categoryChipText, active && { color: item.textColor }]}>{item.label}</Text>
                    </Pressable>
                  )
                })}
              </View>
              {category === 'PERSONAL' ? (
                <Text style={styles.hintText}>개인 일정은 내 일정(노랑)과 상대 일정(살구)으로 구분돼요.</Text>
              ) : null}
            </View>

            {/* 메모 (선택) */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.fieldLabel}>메모 (선택)</Text>
                <Text style={styles.counterText}>
                  {memo.trim().length}/{EVENT_MEMO_MAX}
                </Text>
              </View>
              <TextInput
                value={memo}
                onChangeText={setMemo}
                maxLength={EVENT_MEMO_MAX}
                placeholder="장소나 시간 등 간단한 메모를 남겨 보세요"
                placeholderTextColor={colors.faint}
                multiline
                editable={!submitting}
                style={[styles.input, styles.memoInput]}
                accessibilityLabel="일정 메모"
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            {canDelete ? (
              <Pressable
                onPress={handlePressDelete}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.deleteBtn,
                  submitting && styles.disabledBtn,
                  pressed && !submitting && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="일정 삭제"
              >
                <Text style={styles.deleteBtnText}>삭제</Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={onCancel}
              disabled={submitting}
              style={[styles.footerBtn, styles.cancelBtn, submitting && styles.disabledBtn]}
              accessibilityRole="button"
              accessibilityLabel="취소"
            >
              <Text style={styles.cancelBtnText}>취소</Text>
            </Pressable>

                <Pressable
                  onPress={handleSave}
                  disabled={!validation.valid || submitting}
                  style={({ pressed }) => [
                    styles.footerBtn,
                    styles.saveBtn,
                    (!validation.valid || submitting) && styles.saveBtnDisabled,
                    pressed && validation.valid && !submitting && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !validation.valid || submitting }}
                  accessibilityLabel={isEditMode ? '일정 수정 저장' : '일정 저장'}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Text style={styles.saveBtnText}>{isEditMode ? '수정 저장' : '저장하기'}</Text>
                  )}
                </Pressable>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
  },
  sheet: {
    maxHeight: '88%',
    backgroundColor: CALENDAR_COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: CALENDAR_COLORS.border,
    paddingTop: 10,
    paddingHorizontal: 18,
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: CALENDAR_COLORS.border,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerColorDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  sheetTitle: {
    fontSize: 16,
    color: colors.text,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CALENDAR_COLORS.bg,
  },
  closeText: {
    fontSize: 13,
    color: colors.text2,
  },

  formScroll: {
    flexGrow: 0,
  },
  formContent: {
    gap: 16,
    paddingBottom: 12,
  },
  fieldGroup: {
    gap: 7,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  fieldLabel: {
    fontSize: 12,
    color: colors.text2,
  },
  counterText: {
    fontSize: 11,
    color: colors.faint,
  },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.border,
    backgroundColor: CALENDAR_COLORS.bg,
    fontSize: 14,
    color: colors.text,
  },
  inputFilled: {
    backgroundColor: CALENDAR_COLORS.card,
    borderColor: CALENDAR_COLORS.primaryBorder,
  },
  memoInput: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  hintText: {
    fontSize: 11,
    color: colors.muted,
  },
  errorText: {
    fontSize: 11,
    color: colors.danger,
  },

  rangeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: CALENDAR_COLORS.bg,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.border,
  },
  rangeToggleOn: {
    backgroundColor: CALENDAR_COLORS.primarySoft,
    borderColor: CALENDAR_COLORS.primaryBorder,
  },
  rangeCheck: {
    width: 14,
    height: 14,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.faint,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeCheckOn: {
    borderColor: CALENDAR_COLORS.primary,
    backgroundColor: CALENDAR_COLORS.primary,
  },
  rangeCheckMark: {
    fontSize: 9,
    color: colors.white,
  },
  rangeToggleText: {
    fontSize: 11,
    color: colors.muted,
  },
  rangeToggleTextOn: {
    color: CALENDAR_COLORS.primary,
  },

  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.border,
    backgroundColor: CALENDAR_COLORS.bg,
    gap: 10,
  },
  endDateButton: {
    marginTop: 2,
  },
  dateBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: CALENDAR_COLORS.card,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.border,
    fontSize: 10,
    color: colors.muted,
  },
  dateValue: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
  },
  dateAction: {
    fontSize: 11,
    color: CALENDAR_COLORS.primary,
  },

  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.border,
    backgroundColor: CALENDAR_COLORS.bg,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  categoryChipText: {
    fontSize: 12,
    color: colors.text2,
  },

  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: CALENDAR_COLORS.border,
  },
  footerBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FFC9C9',
  },
  deleteBtnText: {
    fontSize: 13,
    color: colors.danger,
  },
  cancelBtn: {
    backgroundColor: CALENDAR_COLORS.bg,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.border,
  },
  cancelBtnText: {
    fontSize: 14,
    color: colors.text2,
  },
  saveBtn: {
    backgroundColor: CALENDAR_COLORS.primary,
  },
  saveBtnDisabled: {
    backgroundColor: '#C8C1DF',
  },
  saveBtnText: {
    fontSize: 14,
    color: colors.white,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.82,
  },
  readOnlyContent: {
    gap: 14,
    paddingBottom: 14,
  },
  readOnlyBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  readOnlyCategoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  readOnlyTag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#F2C6D5',
    backgroundColor: '#FFF9FB',
  },
  readOnlyTagText: {
    fontSize: 10,
    color: '#A83F62',
  },
  readOnlyCreator: {
    fontSize: 12,
    color: colors.muted,
  },
  readOnlyTitle: {
    fontSize: 17,
    color: colors.text,
    lineHeight: 24,
  },
  readOnlyRow: {
    gap: 5,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.border,
    backgroundColor: CALENDAR_COLORS.bg,
  },
  readOnlyLabel: {
    fontSize: 11,
    color: colors.muted,
  },
  readOnlyValue: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 20,
  },
  readOnlyEmpty: {
    color: colors.faint,
  },
  readOnlyNotice: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: CALENDAR_COLORS.primarySoft,
  },
  readOnlyNoticeText: {
    fontSize: 11,
    color: CALENDAR_COLORS.primary,
    lineHeight: 16,
  },
})
