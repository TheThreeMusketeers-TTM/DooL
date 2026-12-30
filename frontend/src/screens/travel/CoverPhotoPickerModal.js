import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { formatShortDate, formatVisitRange } from '../../utils/koreaMap.js'
import { TRAVEL_COLORS } from './travelMock.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

/**
 * 포토 뷰 지역 대표 사진 변경 피커 모달 (DL-65).
 * - 해당 지역에 올라온 모든 여행 기록의 사진 목록을 모아 보여주고, 현재 대표 사진 배지를 표시한다.
 * - photoId 기반으로 선택 상태를 관리해 추후 대표 사진 변경 API(DL-67/DL-68)와 그대로 연동된다.
 * - 사진이 0장일 때는 안내 문구와 함께 사진 등록으로 유도한다.
 */
export default function CoverPhotoPickerModal({
  visible,
  region,
  photos = [],
  currentCoverPhotoId = null,
  onSelectSave,
  onPressAddPhoto,
  onCancel,
}) {
  const insets = useSafeAreaInsets()
  const [selectedPhotoId, setSelectedPhotoId] = useState(currentCoverPhotoId)
  const [failedMap, setFailedMap] = useState({})
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)

  useEffect(() => {
    if (!visible) return
    const fallbackId = currentCoverPhotoId || photos[0]?.id || null
    setSelectedPhotoId(fallbackId)
    setFailedMap({})
    setSaving(false)
    savingRef.current = false
  }, [visible, currentCoverPhotoId, photos])

  if (!visible || !region) return null

  const selectedPhoto = photos.find((p) => p.id === selectedPhotoId) ?? photos[0] ?? null
  const isUnchanged = Boolean(selectedPhoto && selectedPhoto.id === currentCoverPhotoId)

  const handleSave = async () => {
    if (!selectedPhoto || savingRef.current) return
    if (isUnchanged) {
      onCancel?.()
      return
    }
    savingRef.current = true
    setSaving(true)
    try {
      await onSelectSave?.(region.code, selectedPhoto.id)
    } catch (e) {
      showDialog('대표 사진을 변경하지 못했어요', e?.userMessage || '잠시 후 다시 시도해 주세요.')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => !saving && onCancel?.()}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => !saving && onCancel?.()}
          accessibilityLabel="대표 사진 선택 닫기"
        />

        <View
          style={[
            styles.sheet,
            {
              marginTop: insets.top + 28,
              marginBottom: Math.max(insets.bottom, 16) + 12,
            },
          ]}
        >
          {/* 헤더 */}
          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title}>{region.shortName} 대표 사진 선택</Text>
              <Text style={styles.subtitle}>
                포토 뷰 지도의 {region.name} 영역에 표시돼요 · 총 {photos.length}장
              </Text>
            </View>
            <Pressable
              onPress={() => !saving && onCancel?.()}
              hitSlop={8}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="닫기"
            >
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          {photos.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>등록된 {region.shortName} 사진이 아직 없어요</Text>
              <Text style={styles.emptySub}>
                여행 기록에 사진을 올리면 포토 뷰 지도 퍼즐을 원하는 사진으로 꾸밀 수 있어요!
              </Text>
              <Pressable
                onPress={() => onPressAddPhoto?.(region)}
                style={({ pressed }) => [styles.emptyBtn, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={styles.emptyBtnText}>+ 여행 사진 올리기</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* 선택 중인 대표 사진 미리보기 */}
              {selectedPhoto && (
                <View style={styles.previewCard}>
                  {failedMap[selectedPhoto.id] ? (
                    <View style={[styles.previewThumb, styles.thumbFallback]}>
                      <Text style={styles.fallbackText}>사진</Text>
                    </View>
                  ) : (
                    <Image
                      source={{ uri: selectedPhoto.photoUrl }}
                      style={styles.previewThumb}
                      resizeMode="cover"
                      onError={() => setFailedMap((cur) => ({ ...cur, [selectedPhoto.id]: true }))}
                    />
                  )}
                  <View style={styles.previewInfo}>
                    <View style={styles.previewBadgeRow}>
                      <View style={styles.previewBadge}>
                        <Text style={styles.previewBadgeText}>
                          {selectedPhoto.id === currentCoverPhotoId ? '현재 대표 사진' : '선택한 사진'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.previewDate}>
                      {formatVisitRange(selectedPhoto.visitDate, selectedPhoto.visitEndDate)}
                    </Text>
                    <Text style={styles.previewCreator}>
                      작성자 {selectedPhoto.creatorNickname}
                    </Text>
                  </View>
                </View>
              )}

              {/* 해당 지역 전체 사진 3열 그리드 */}
              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.gridWrap}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.grid}>
                  {photos.map((photo) => {
                    const isCurrent = photo.id === currentCoverPhotoId
                    const isSelected = photo.id === selectedPhoto?.id
                    const failed = Boolean(failedMap[photo.id])

                    return (
                      <Pressable
                        key={photo.id}
                        onPress={() => setSelectedPhotoId(photo.id)}
                        style={({ pressed }) => [
                          styles.photoCell,
                          isSelected && styles.photoCellSelected,
                          pressed && styles.pressed,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={`${formatShortDate(photo.visitDate)} 사진 선택`}
                      >
                        {failed ? (
                          <View style={[styles.cellImage, styles.thumbFallback]}>
                            <Text style={styles.fallbackText}>불러오기 실패</Text>
                          </View>
                        ) : (
                          <Image
                            source={{ uri: photo.photoUrl }}
                            style={styles.cellImage}
                            resizeMode="cover"
                            onError={() => setFailedMap((cur) => ({ ...cur, [photo.id]: true }))}
                          />
                        )}

                        {isCurrent && (
                          <View style={styles.currentBadge}>
                            <Text style={styles.currentBadgeText}>대표</Text>
                          </View>
                        )}

                        {isSelected && (
                          <View style={styles.checkBadge}>
                            <Text style={styles.checkBadgeText}>✓</Text>
                          </View>
                        )}

                        <View style={styles.cellDateBar}>
                          <Text style={styles.cellDateText}>{formatShortDate(photo.visitDate)}</Text>
                        </View>
                      </Pressable>
                    )
                  })}
                </View>
              </ScrollView>

              {/* 하단 버튼 */}
              <View style={styles.footer}>
                <Pressable
                  onPress={() => !saving && onCancel?.()}
                  disabled={saving}
                  style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <Text style={styles.cancelBtnText}>취소</Text>
                </Pressable>
                <Pressable
                  onPress={handleSave}
                  disabled={saving || !selectedPhoto}
                  style={({ pressed }) => [
                    styles.saveBtn,
                    isUnchanged && styles.saveBtnSubtle,
                    saving && styles.disabled,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="대표 사진 적용"
                >
                  {saving ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Text style={styles.saveBtnText}>
                      {isUnchanged ? '현재 대표 사진 유지' : '대표 사진 적용'}
                    </Text>
                  )}
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 22, 38, 0.52)',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  sheet: {
    flex: 1,
    maxHeight: '84%',
    backgroundColor: TRAVEL_COLORS.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    paddingTop: 16,
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  headerTextWrap: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15,
    color: colors.text,
  },
  subtitle: {
    fontSize: 10,
    color: TRAVEL_COLORS.textMuted,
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
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: TRAVEL_COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    padding: 10,
    marginBottom: 12,
  },
  previewThumb: {
    width: 66,
    height: 66,
    borderRadius: 12,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  previewInfo: {
    flex: 1,
    gap: 4,
  },
  previewBadgeRow: {
    flexDirection: 'row',
  },
  previewBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  previewBadgeText: {
    fontSize: 10,
    color: TRAVEL_COLORS.primaryDark,
  },
  previewDate: {
    fontSize: 12,
    color: colors.text,
  },
  previewCreator: {
    fontSize: 10,
    color: TRAVEL_COLORS.textMuted,
  },
  scroll: {
    flex: 1,
  },
  gridWrap: {
    paddingBottom: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoCell: {
    width: '31.5%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: TRAVEL_COLORS.border,
    backgroundColor: TRAVEL_COLORS.card,
  },
  photoCellSelected: {
    borderColor: TRAVEL_COLORS.primary,
    borderWidth: 2.5,
  },
  cellImage: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: TRAVEL_COLORS.primarySoft,
    padding: 4,
  },
  fallbackText: {
    fontSize: 9,
    color: TRAVEL_COLORS.textMuted,
    textAlign: 'center',
  },
  currentBadge: {
    position: 'absolute',
    top: 5,
    left: 5,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 6,
    backgroundColor: 'rgba(26, 22, 38, 0.74)',
  },
  currentBadgeText: {
    fontSize: 9,
    color: colors.white,
  },
  checkBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: TRAVEL_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadgeText: {
    fontSize: 11,
    color: colors.white,
  },
  cellDateBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 2.5,
    backgroundColor: 'rgba(26, 22, 38, 0.58)',
    alignItems: 'center',
  },
  cellDateText: {
    fontSize: 8.5,
    color: colors.white,
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: TRAVEL_COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    paddingVertical: 32,
    paddingHorizontal: 18,
  },
  emptyTitle: {
    fontSize: 13,
    color: colors.text,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 14,
  },
  emptyBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: TRAVEL_COLORS.primary,
  },
  emptyBtnText: {
    fontSize: 12,
    color: colors.white,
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
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    backgroundColor: TRAVEL_COLORS.card,
  },
  cancelBtnText: {
    fontSize: 12,
    color: TRAVEL_COLORS.textMuted,
  },
  saveBtn: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: TRAVEL_COLORS.primary,
  },
  saveBtnSubtle: {
    backgroundColor: '#9D8ED6',
  },
  saveBtnText: {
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
