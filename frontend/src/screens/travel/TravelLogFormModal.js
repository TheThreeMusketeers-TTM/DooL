import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text, TextInput } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { todayKST } from '../../utils/dday.js'
import {
  KOREA_REGIONS,
  MAX_TRAVEL_CONTENT_LENGTH,
  MAX_TRAVEL_PHOTOS,
  formatVisitDate,
  getTripDurationLabel,
  movePhotoInList,
  validateTravelLogInput,
} from '../../utils/koreaMap.js'
import ConfirmDialogModal from '../../components/ConfirmDialogModal.js'
import DatePickerModal from '../../components/DatePickerModal.js'
import PhotoViewerModal from './PhotoViewerModal.js'
import { TRAVEL_COLORS } from './travelMock.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

/**
 * 여행 기록 등록·수정 모달 (DL-64).
 * - initialLog가 없으면 등록 모드, 있으면 수정 모드로 동작하며 기존 값을 초기값으로 채운다.
 * - 지역(19개 변경 가능), 방문 날짜·연박, 다중 사진(최대 10장, 순서 이동·삭제),
 *   여행 일기(한 줄 코멘트~긴 일기 TEXT 멀티라인)를 지원한다.
 */
export default function TravelLogFormModal({
  visible,
  initialRegionCode = 'SEOUL',
  initialLog = null,
  onCancel,
  onSubmit,
  onDelete,
}) {
  const insets = useSafeAreaInsets()
  const [region, setRegion] = useState(initialRegionCode)
  const [visitDate, setVisitDate] = useState(() => todayKST())
  const [useRange, setUseRange] = useState(false)
  const [visitEndDate, setVisitEndDate] = useState(() => todayKST())
  const [content, setContent] = useState('')
  const [photos, setPhotos] = useState([])
  const [datePickerTarget, setDatePickerTarget] = useState(null) // 'start' | 'end' | null
  const [pickingPhoto, setPickingPhoto] = useState(false)
  const [viewerIndex, setViewerIndex] = useState(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  useEffect(() => {
    if (!visible) return
    const today = todayKST()
    if (initialLog) {
      const hasRange = Boolean(initialLog.visitEndDate && initialLog.visitEndDate > initialLog.visitDate)
      setRegion(initialLog.region || initialRegionCode || 'SEOUL')
      setVisitDate(initialLog.visitDate || today)
      setUseRange(hasRange)
      setVisitEndDate(hasRange ? initialLog.visitEndDate : initialLog.visitDate || today)
      setContent(initialLog.content ?? '')
      setPhotos(
        Array.isArray(initialLog.photos)
          ? initialLog.photos.map((p, idx) => ({ ...p, sortOrder: idx }))
          : [],
      )
    } else {
      setRegion(initialRegionCode || 'SEOUL')
      setVisitDate(today)
      setUseRange(false)
      setVisitEndDate(today)
      setContent('')
      setPhotos([])
    }
    setDatePickerTarget(null)
    setPickingPhoto(false)
    setViewerIndex(null)
    setDeleteConfirmOpen(false)
    setSubmitting(false)
    submittingRef.current = false
  }, [visible, initialRegionCode, initialLog])

  if (!visible) return null

  const isEditMode = Boolean(initialLog)
  const canDelete = Boolean(isEditMode && onDelete)

  const effectiveEndDate = useRange ? visitEndDate : null
  const validation = validateTravelLogInput({ region, visitDate, visitEndDate: effectiveEndDate, content, photos })
  const durationLabel = useRange ? getTripDurationLabel(visitDate, visitEndDate) : null
  const remainingSlots = Math.max(0, MAX_TRAVEL_PHOTOS - photos.length)

  const handleToggleRange = () => {
    setDatePickerTarget(null)
    setUseRange((prev) => {
      const next = !prev
      if (next && (!visitEndDate || visitEndDate < visitDate)) {
        setVisitEndDate(visitDate)
      }
      return next
    })
  }

  const applyStartDate = (picked) => {
    setVisitDate(picked)
    if (useRange && visitEndDate < picked) {
      setVisitEndDate(picked)
    }
  }

  const openDatePicker = (target) => {
    setDatePickerTarget(target)
  }

  const handleSelectCalendarDate = (picked) => {
    if (datePickerTarget === 'start') applyStartDate(picked)
    else if (datePickerTarget === 'end') setVisitEndDate(picked)
    setDatePickerTarget(null)
  }

  const handlePickPhotos = async () => {
    if (pickingPhoto || submittingRef.current) return
    if (remainingSlots <= 0) {
      showDialog('사진 첨부 한도', `사진은 최대 ${MAX_TRAVEL_PHOTOS}장까지 올릴 수 있어요.`)
      return
    }

    setPickingPhoto(true)
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) {
        showDialog(
          '앨범 접근 권한이 필요해요',
          '여행 사진을 올리려면 기기 설정에서 사진(앨범) 접근 권한을 허용해 주세요.',
        )
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 0.85,
      })

      if (result.canceled || !Array.isArray(result.assets)) return

      const picked = result.assets
        .filter((asset) => Boolean(asset?.uri))
        .slice(0, remainingSlots)
        .map((asset, idx) => ({
          id: `draft-photo-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          photoUrl: asset.uri,
          fileName: asset.fileName ?? null,
          mimeType: asset.mimeType ?? null,
        }))

      if (!picked.length) return
      setPhotos((cur) =>
        [...cur, ...picked]
          .slice(0, MAX_TRAVEL_PHOTOS)
          .map((p, idx) => ({ ...p, sortOrder: idx })),
      )
    } catch {
      showDialog('사진을 불러오지 못했어요', '앨범에서 사진을 가져오는 중 문제가 생겼어요. 다시 시도해 주세요.')
    } finally {
      setPickingPhoto(false)
    }
  }

  const handleRemovePhoto = (index) => {
    setPhotos((cur) => cur.filter((_, idx) => idx !== index).map((p, idx) => ({ ...p, sortOrder: idx })))
  }

  const handleMovePhoto = (index, delta) => {
    setPhotos((cur) => movePhotoInList(cur, index, delta))
  }

  const handleSave = async () => {
    if (!validation.valid || submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    try {
      await onSubmit({
        region,
        visitDate,
        visitEndDate: useRange && visitEndDate > visitDate ? visitEndDate : null,
        content: content.trim(),
        photos,
      })
    } catch (e) {
      showDialog('저장하지 못했어요', e?.userMessage || '잠시 후 다시 시도해 주세요.')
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
      await onDelete(initialLog)
      setDeleteConfirmOpen(false)
    } catch (e) {
      setDeleteConfirmOpen(false)
      showDialog('삭제하지 못했어요', e?.userMessage || '잠시 후 다시 시도해 주세요.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const handlePressDelete = () => {
    if (!canDelete || submittingRef.current) return
    setDeleteConfirmOpen(true)
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => !submitting && onCancel?.()}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => !submitting && onCancel?.()}
          accessibilityLabel="여행 기록 작성 닫기"
        />

        <View
          style={[
            styles.sheet,
            {
              marginTop: insets.top + 24,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          {/* 헤더 */}
          <View style={styles.header}>
            <Text style={styles.title}>{isEditMode ? '여행 기록 수정' : '여행 기록 남기기'}</Text>
            <Pressable
              onPress={() => !submitting && onCancel?.()}
              hitSlop={8}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="닫기"
            >
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.formBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* 지역 선택 */}
            <View style={styles.field}>
              <Text style={styles.label}>여행 지역</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.regionChips}
              >
                {KOREA_REGIONS.map((item) => {
                  const selected = item.code === region
                  return (
                    <Pressable
                      key={item.code}
                      onPress={() => setRegion(item.code)}
                      style={({ pressed }) => [
                        styles.regionChip,
                        selected && styles.regionChipSelected,
                        pressed && styles.pressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                    >
                      <Text style={[styles.regionChipText, selected && styles.regionChipTextSelected]}>
                        {item.shortName}
                      </Text>
                    </Pressable>
                  )
                })}
              </ScrollView>
            </View>

            {/* 방문 날짜 (단일 / 연박 선택 토글) */}
            <View style={styles.field}>
              <View style={styles.labelRow}>
                <View style={styles.dateLabelLeft}>
                  <Text style={styles.label}>{useRange ? '여행 기간' : '방문 날짜'}</Text>
                  {durationLabel && (
                    <View style={styles.durationBadge}>
                      <Text style={styles.durationBadgeText}>{durationLabel}</Text>
                    </View>
                  )}
                </View>
                <Pressable
                  onPress={handleToggleRange}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.rangeToggle,
                    useRange && styles.rangeToggleOn,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: useRange }}
                >
                  <Text style={[styles.rangeToggleText, useRange && styles.rangeToggleTextOn]}>
                    {useRange ? '연박 해제' : '+ 연박(종료일)'}
                  </Text>
                </Pressable>
              </View>

              <Pressable
                onPress={() => openDatePicker('start')}
                style={({ pressed }) => [styles.dateBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={useRange ? '여행 시작 날짜 선택' : '방문 날짜 선택'}
              >
                <Text style={styles.dateValue}>
                  {useRange ? `시작 · ${formatVisitDate(visitDate)}` : formatVisitDate(visitDate)}
                </Text>
                <Text style={styles.dateChangeText}>변경</Text>
              </Pressable>

              {useRange && (
                <Pressable
                  onPress={() => openDatePicker('end')}
                  style={({ pressed }) => [styles.dateBtn, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="여행 종료 날짜 선택"
                >
                  <Text style={styles.dateValue}>종료 · {formatVisitDate(visitEndDate)}</Text>
                  <Text style={styles.dateChangeText}>변경</Text>
                </Pressable>
              )}
            </View>

            {/* 다중 사진 선택 */}
            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>
                  사진 ({photos.length} / {MAX_TRAVEL_PHOTOS})
                </Text>
                <Text style={styles.labelHint}>첫 번째 사진이 기본 대표 사진이 돼요</Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.photoList}
              >
                <Pressable
                  onPress={handlePickPhotos}
                  disabled={remainingSlots <= 0 || pickingPhoto}
                  style={({ pressed }) => [
                    styles.addPhotoBox,
                    (remainingSlots <= 0 || pickingPhoto) && styles.disabled,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="앨범에서 사진 선택"
                >
                  {pickingPhoto ? (
                    <ActivityIndicator size="small" color={TRAVEL_COLORS.primary} />
                  ) : (
                    <>
                      <Text style={styles.addPhotoPlus}>+</Text>
                      <Text style={styles.addPhotoLabel}>
                        {remainingSlots > 0 ? '사진 추가' : '최대 10장'}
                      </Text>
                    </>
                  )}
                </Pressable>

                {photos.map((photo, idx) => (
                  <View key={photo.id} style={styles.photoCard}>
                    <Pressable
                      onPress={() => setViewerIndex(idx)}
                      style={styles.photoThumbBtn}
                      accessibilityRole="button"
                      accessibilityLabel={`${idx + 1}번 사진 크게 미리보기`}
                    >
                      <Image source={{ uri: photo.photoUrl }} style={styles.photoThumb} resizeMode="cover" />
                    </Pressable>

                    <View style={styles.photoTopOverlay}>
                      <View style={[styles.orderBadge, idx === 0 && styles.orderBadgeFirst]}>
                        <Text style={styles.orderBadgeText}>{idx === 0 ? '대표' : idx + 1}</Text>
                      </View>
                      <Pressable
                        onPress={() => handleRemovePhoto(idx)}
                        hitSlop={4}
                        style={styles.removePhotoBtn}
                        accessibilityRole="button"
                        accessibilityLabel={`${idx + 1}번 사진 삭제`}
                      >
                        <Text style={styles.removePhotoText}>✕</Text>
                      </Pressable>
                    </View>

                    {photos.length > 1 && (
                      <View style={styles.reorderBar}>
                        <Pressable
                          onPress={() => handleMovePhoto(idx, -1)}
                          disabled={idx === 0}
                          style={[styles.reorderBtn, idx === 0 && styles.disabled]}
                          accessibilityLabel="사진 왼쪽으로 이동"
                        >
                          <Text style={styles.reorderText}>‹</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => handleMovePhoto(idx, 1)}
                          disabled={idx === photos.length - 1}
                          style={[styles.reorderBtn, idx === photos.length - 1 && styles.disabled]}
                          accessibilityLabel="사진 오른쪽으로 이동"
                        >
                          <Text style={styles.reorderText}>›</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                ))}
              </ScrollView>
            </View>

            {/* 여행 일기 (한 줄 코멘트 ~ 긴 일기 TEXT) */}
            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>여행 일기</Text>
                <Text style={styles.counterText}>
                  {content.length} / {MAX_TRAVEL_CONTENT_LENGTH}
                </Text>
              </View>
              <TextInput
                value={content}
                onChangeText={setContent}
                placeholder="짧은 한 줄 소감이나 그날의 여행 일기를 자유롭게 적어보세요"
                placeholderTextColor="#B0ACA4"
                multiline
                maxLength={MAX_TRAVEL_CONTENT_LENGTH}
                textAlignVertical="top"
                style={styles.diaryInput}
              />
            </View>

            {!validation.valid && validation.error && (
              <Text style={styles.hintError}>{validation.error}</Text>
            )}
          </ScrollView>

          {/* 하단 버튼 */}
          <View style={styles.footer}>
            {canDelete && (
              <Pressable
                onPress={handlePressDelete}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.deleteBtn,
                  submitting && styles.disabled,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="여행 기록 삭제"
              >
                <Text style={styles.deleteBtnText}>삭제</Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => !submitting && onCancel?.()}
              disabled={submitting}
              style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={styles.cancelBtnText}>취소</Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
              disabled={!validation.valid || submitting}
              style={({ pressed }) => [
                styles.saveBtn,
                (!validation.valid || submitting) && styles.saveBtnDisabled,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="여행 기록 저장"
            >
              {submitting ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.saveBtnText}>{isEditMode ? '수정 저장' : '기록 저장'}</Text>
              )}
            </Pressable>
          </View>
        </View>

        <PhotoViewerModal
          visible={viewerIndex != null}
          photos={photos}
          initialIndex={viewerIndex ?? 0}
          onClose={() => setViewerIndex(null)}
        />

        <DatePickerModal
          visible={datePickerTarget != null}
          title={
            datePickerTarget === 'end'
              ? '종료 날짜 선택'
              : useRange
                ? '시작 날짜 선택'
                : '방문 날짜 선택'
          }
          selectedDate={datePickerTarget === 'end' ? visitEndDate : visitDate}
          minDate={datePickerTarget === 'end' ? visitDate : null}
          rangeStart={useRange ? visitDate : null}
          rangeEnd={useRange ? visitEndDate : null}
          onSelectDate={handleSelectCalendarDate}
          onCancel={() => setDatePickerTarget(null)}
        />

        <ConfirmDialogModal
          visible={deleteConfirmOpen}
          title="여행 기록을 삭제할까요?"
          message="삭제한 기록과 사진은 되돌릴 수 없어요."
          confirmLabel="삭제"
          cancelLabel="취소"
          destructive
          loading={submitting}
          onCancel={() => !submitting && setDeleteConfirmOpen(false)}
          onConfirm={runDelete}
        />
      </KeyboardAvoidingView>
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 22, 38, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: TRAVEL_COLORS.bg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    color: colors.text,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: TRAVEL_COLORS.card,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 13,
    color: TRAVEL_COLORS.textMuted,
  },
  scroll: {
    flexGrow: 0,
  },
  formBody: {
    gap: 14,
    paddingBottom: 12,
  },
  field: {
    gap: 7,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 12,
    color: colors.text,
  },
  labelHint: {
    fontSize: 10,
    color: TRAVEL_COLORS.textMuted,
  },
  counterText: {
    fontSize: 10,
    color: TRAVEL_COLORS.textMuted,
  },
  regionChips: {
    gap: 6,
  },
  regionChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    backgroundColor: TRAVEL_COLORS.card,
  },
  regionChipSelected: {
    backgroundColor: TRAVEL_COLORS.primary,
    borderColor: TRAVEL_COLORS.primaryDark,
  },
  regionChipText: {
    fontSize: 11,
    color: colors.text,
  },
  regionChipTextSelected: {
    color: colors.white,
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    backgroundColor: TRAVEL_COLORS.card,
  },
  dateLabelLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  durationBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  durationBadgeText: {
    fontSize: 10,
    color: TRAVEL_COLORS.primaryDark,
  },
  rangeToggle: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    backgroundColor: TRAVEL_COLORS.card,
  },
  rangeToggleOn: {
    borderColor: TRAVEL_COLORS.primaryBorder,
    backgroundColor: TRAVEL_COLORS.primarySoft,
  },
  rangeToggleText: {
    fontSize: 10,
    color: TRAVEL_COLORS.textMuted,
  },
  rangeToggleTextOn: {
    color: TRAVEL_COLORS.primaryDark,
  },
  dateValue: {
    fontSize: 13,
    color: colors.text,
  },
  dateChangeText: {
    fontSize: 11,
    color: TRAVEL_COLORS.primaryDark,
  },
  photoList: {
    gap: 8,
  },
  addPhotoBox: {
    width: 86,
    height: 108,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: TRAVEL_COLORS.primaryBorder,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPhotoPlus: {
    fontSize: 20,
    color: TRAVEL_COLORS.primaryDark,
  },
  addPhotoLabel: {
    fontSize: 10,
    color: TRAVEL_COLORS.primaryDark,
  },
  photoCard: {
    width: 86,
    height: 108,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    backgroundColor: TRAVEL_COLORS.card,
  },
  photoThumbBtn: {
    width: '100%',
    height: '100%',
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  photoTopOverlay: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 6,
    backgroundColor: 'rgba(26, 22, 38, 0.72)',
  },
  orderBadgeFirst: {
    backgroundColor: TRAVEL_COLORS.primary,
  },
  orderBadgeText: {
    fontSize: 9,
    color: colors.white,
  },
  removePhotoBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(26, 22, 38, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePhotoText: {
    fontSize: 10,
    color: colors.white,
  },
  reorderBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: 'rgba(26, 22, 38, 0.62)',
  },
  reorderBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 3,
  },
  reorderText: {
    fontSize: 13,
    color: colors.white,
  },
  diaryInput: {
    minHeight: 118,
    maxHeight: 200,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    backgroundColor: TRAVEL_COLORS.card,
    padding: 12,
    fontSize: 12,
    lineHeight: 20,
    color: colors.text,
  },
  hintError: {
    fontSize: 11,
    color: '#C85A68',
  },
  footer: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: TRAVEL_COLORS.border,
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    backgroundColor: TRAVEL_COLORS.card,
  },
  cancelBtnText: {
    fontSize: 13,
    color: TRAVEL_COLORS.textMuted,
  },
  deleteBtn: {
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F3C7D1',
    backgroundColor: '#FDECF0',
  },
  deleteBtnText: {
    fontSize: 13,
    color: '#C84B62',
  },
  saveBtn: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: TRAVEL_COLORS.primary,
  },
  saveBtnDisabled: {
    backgroundColor: '#CFCAC0',
  },
  saveBtnText: {
    fontSize: 13,
    color: colors.white,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.8,
  },
})
