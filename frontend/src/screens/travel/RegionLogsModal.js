import { useState } from 'react'
import { Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import ConfirmDialogModal from '../../components/ConfirmDialogModal.js'
import { colors } from '../../theme/colors.js'
import { canEditTravelLog, formatVisitRange, getTripDurationLabel } from '../../utils/koreaMap.js'
import PhotoViewerModal from './PhotoViewerModal.js'
import { TRAVEL_COLORS } from './travelMock.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const COLLAPSE_THRESHOLD = 90

function TravelLogCard({ log, currentUserId = 'me', deleting = false, onPressPhoto, onPressEdit, onRequestDelete }) {
  const [expanded, setExpanded] = useState(false)
  const [failedPhotos, setFailedPhotos] = useState({})
  const photos = Array.isArray(log.photos) ? log.photos : []
  const content = log.content ?? ''
  const isLongText = content.length > COLLAPSE_THRESHOLD || content.split('\n').length > 3
  const durationLabel = getTripDurationLabel(log.visitDate, log.visitEndDate)
  const editable = canEditTravelLog(log, currentUserId)

  return (
    <View style={styles.logCard}>
      <View style={styles.logHeader}>
        <View style={styles.logDateWrap}>
          <Text style={styles.logDate}>{formatVisitRange(log.visitDate, log.visitEndDate)}</Text>
          {durationLabel && (
            <View style={styles.durationPill}>
              <Text style={styles.durationPillText}>{durationLabel}</Text>
            </View>
          )}
          <Text style={styles.logCreator}>· {log.creatorNickname ?? '우리'}</Text>
        </View>
        <View style={styles.logHeaderRight}>
          {photos.length > 0 && (
            <View style={styles.photoBadge}>
              <Text style={styles.photoBadgeText}>사진 {photos.length}장</Text>
            </View>
          )}
          {editable && onPressEdit && (
            <Pressable
              onPress={() => onPressEdit(log)}
              disabled={deleting}
              hitSlop={6}
              style={({ pressed }) => [styles.editChip, deleting && styles.disabled, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="여행 기록 수정"
            >
              <Text style={styles.editChipText}>수정</Text>
            </Pressable>
          )}
          {editable && onRequestDelete && (
            <Pressable
              onPress={() => onRequestDelete(log)}
              disabled={deleting}
              hitSlop={6}
              style={({ pressed }) => [styles.deleteChip, deleting && styles.disabled, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="여행 기록 삭제"
            >
              <Text style={styles.deleteChipText}>삭제</Text>
            </Pressable>
          )}
        </View>
      </View>

      {photos.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.photoRow}
        >
          {photos.map((photo, idx) => {
            const failed = Boolean(failedPhotos[photo.id])
            return failed ? (
              <View key={photo.id} style={[styles.photoItem, styles.photoFallback]}>
                <Text style={styles.photoFallbackText}>사진을 불러올 수 없어요</Text>
              </View>
            ) : (
              <Pressable
                key={photo.id}
                onPress={() => onPressPhoto?.(photos, idx)}
                style={({ pressed }) => [styles.photoFrame, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`${idx + 1}번 사진 크게 보기`}
              >
                <Image
                  source={{ uri: photo.photoUrl }}
                  style={photos.length === 1 ? styles.photoSingle : styles.photoItem}
                  resizeMode="cover"
                  onError={() => setFailedPhotos((cur) => ({ ...cur, [photo.id]: true }))}
                />
                {photos.length > 1 && (
                  <View style={styles.photoIndexPill}>
                    <Text style={styles.photoIndexText}>
                      {idx + 1}/{photos.length}
                    </Text>
                  </View>
                )}
              </Pressable>
            )
          })}
        </ScrollView>
      )}

      {content ? (
        <View style={styles.contentWrap}>
          <Text
            style={styles.contentText}
            numberOfLines={!expanded && isLongText ? 4 : undefined}
          >
            {content}
          </Text>
          {isLongText && (
            <Pressable
              onPress={() => setExpanded((prev) => !prev)}
              hitSlop={6}
              style={styles.moreBtn}
              accessibilityRole="button"
            >
              <Text style={styles.moreBtnText}>{expanded ? '접기' : '일기 더 보기'}</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <Text style={styles.noContentText}>사진으로 남긴 여행 기록이에요</Text>
      )}
    </View>
  )
}

/**
 * 선택한 지역의 여행 기록 목록 모달 (DL-64).
 * - 다중 사진 가로 스크롤, 긴 여행 일기 더 보기/접기, 미방문 지역 빈 화면 안내를 제공한다.
 */
export default function RegionLogsModal({
  visible,
  region,
  logs = [],
  coverPhotoUrl = null,
  photoCount = 0,
  currentUserId = 'me',
  onPressAdd,
  onPressChangeCover,
  onPressEdit,
  onPressDelete,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const [viewerState, setViewerState] = useState({ visible: false, photos: [], initialIndex: 0 })
  const [pendingDeleteLog, setPendingDeleteLog] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  if (!region) return null

  const openPhotoViewer = (photos, index) => {
    setViewerState({ visible: true, photos, initialIndex: index })
  }

  const closePhotoViewer = () => {
    setViewerState((cur) => ({ ...cur, visible: false }))
  }

  const handleConfirmDelete = async () => {
    if (!pendingDeleteLog || !onPressDelete || deletingId) return
    const targetLog = pendingDeleteLog
    setDeletingId(targetLog.id)
    try {
      await onPressDelete(targetLog)
      setPendingDeleteLog(null)
    } catch (e) {
      setPendingDeleteLog(null)
      showDialog('삭제하지 못했어요', e?.userMessage || '잠시 후 다시 시도해 주세요.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="기록 목록 닫기" />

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
            <View style={styles.headerTitleWrap}>
              <Text style={styles.title}>{region.name}</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>기록 {logs.length}개</Text>
              </View>
            </View>
            <View style={styles.headerRight}>
              <Pressable
                onPress={onPressAdd}
                style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`${region.shortName} 새 기록 남기기`}
              >
                <Text style={styles.addBtnText}>+ 기록</Text>
              </Pressable>
              <Pressable
                onPress={onClose}
                hitSlop={8}
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="닫기"
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </Pressable>
            </View>
          </View>

          {/* 포토 뷰 지역 대표 사진 변경 배너 */}
          {onPressChangeCover && logs.length > 0 && (
            <Pressable
              onPress={onPressChangeCover}
              style={({ pressed }) => [styles.coverBanner, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`${region.shortName} 대표 사진 변경`}
            >
              {coverPhotoUrl ? (
                <Image source={{ uri: coverPhotoUrl }} style={styles.coverBannerThumb} resizeMode="cover" />
              ) : (
                <View style={[styles.coverBannerThumb, styles.coverBannerEmpty]}>
                  <Text style={styles.coverBannerEmptyText}>사진</Text>
                </View>
              )}
              <View style={styles.coverBannerTextWrap}>
                <Text style={styles.coverBannerTitle}>포토 뷰 지역 대표 사진</Text>
                <Text style={styles.coverBannerSub}>
                  {photoCount > 0 ? `올린 사진 ${photoCount}장 중에서 고르기` : '사진을 올리면 지도 퍼즐을 채울 수 있어요'}
                </Text>
              </View>
              <View style={styles.coverBannerBtn}>
                <Text style={styles.coverBannerBtnText}>변경 ›</Text>
              </View>
            </Pressable>
          )}

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {logs.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>아직 {region.shortName} 여행 기록이 없어요</Text>
                <Text style={styles.emptySub}>
                  함께 찍은 사진과 그날의 일기를 남겨 첫 발자취를 채워보세요!
                </Text>
                <Pressable
                  onPress={onPressAdd}
                  style={({ pressed }) => [styles.emptyCta, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <Text style={styles.emptyCtaText}>+ 첫 여행 기록 남기기</Text>
                </Pressable>
              </View>
            ) : (
              logs.map((log) => (
                <TravelLogCard
                  key={log.id}
                  log={log}
                  currentUserId={currentUserId}
                  deleting={deletingId === log.id}
                  onPressPhoto={openPhotoViewer}
                  onPressEdit={onPressEdit}
                  onRequestDelete={onPressDelete ? setPendingDeleteLog : undefined}
                />
              ))
            )}
          </ScrollView>
        </View>

        <PhotoViewerModal
          visible={viewerState.visible}
          photos={viewerState.photos}
          initialIndex={viewerState.initialIndex}
          onClose={closePhotoViewer}
        />

        <ConfirmDialogModal
          visible={Boolean(pendingDeleteLog)}
          title="여행 기록을 삭제할까요?"
          message="삭제한 기록과 사진은 되돌릴 수 없어요."
          confirmLabel="삭제"
          cancelLabel="취소"
          destructive
          loading={Boolean(deletingId)}
          onCancel={() => !deletingId && setPendingDeleteLog(null)}
          onConfirm={handleConfirmDelete}
        />
      </View>
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 22, 38, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  sheet: {
    flex: 1,
    maxHeight: '85%',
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
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  title: {
    fontSize: 16,
    color: colors.text,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  countBadgeText: {
    fontSize: 10,
    color: TRAVEL_COLORS.primaryDark,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: TRAVEL_COLORS.primary,
  },
  addBtnText: {
    fontSize: 11,
    color: colors.white,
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
    flex: 1,
  },
  coverBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: TRAVEL_COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
    padding: 9,
    marginBottom: 10,
  },
  coverBannerThumb: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
  },
  coverBannerEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverBannerEmptyText: {
    fontSize: 9,
    color: TRAVEL_COLORS.primaryDark,
  },
  coverBannerTextWrap: {
    flex: 1,
    gap: 2,
  },
  coverBannerTitle: {
    fontSize: 11,
    color: colors.text,
  },
  coverBannerSub: {
    fontSize: 10,
    color: TRAVEL_COLORS.textMuted,
  },
  coverBannerBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: TRAVEL_COLORS.primarySoft,
  },
  coverBannerBtnText: {
    fontSize: 10,
    color: TRAVEL_COLORS.primaryDark,
  },
  listContent: {
    gap: 10,
    paddingBottom: 10,
  },
  logCard: {
    backgroundColor: TRAVEL_COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    padding: 12,
  },
  logHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  logDateWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    flex: 1,
  },
  durationPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 999,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  durationPillText: {
    fontSize: 9,
    color: TRAVEL_COLORS.primaryDark,
  },
  logDate: {
    fontSize: 12,
    color: colors.text,
  },
  logCreator: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
  },
  photoBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: TRAVEL_COLORS.bg,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
  },
  photoBadgeText: {
    fontSize: 10,
    color: TRAVEL_COLORS.textMuted,
  },
  logHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  editChipText: {
    fontSize: 10,
    color: TRAVEL_COLORS.primaryDark,
  },
  deleteChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#FDECF0',
    borderWidth: 1,
    borderColor: '#F3C7D1',
  },
  deleteChipText: {
    fontSize: 10,
    color: '#C84B62',
  },
  disabled: {
    opacity: 0.45,
  },
  photoRow: {
    gap: 8,
    marginBottom: 10,
  },
  photoFrame: {
    position: 'relative',
  },
  photoSingle: {
    width: 240,
    height: 168,
    borderRadius: 12,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
  },
  photoItem: {
    width: 156,
    height: 156,
    borderRadius: 12,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
  },
  photoFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  photoFallbackText: {
    fontSize: 10,
    color: TRAVEL_COLORS.textMuted,
    textAlign: 'center',
  },
  photoIndexPill: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(26, 22, 38, 0.68)',
  },
  photoIndexText: {
    fontSize: 9,
    color: colors.white,
  },
  contentWrap: {
    backgroundColor: TRAVEL_COLORS.bg,
    borderRadius: 10,
    padding: 10,
  },
  contentText: {
    fontSize: 12,
    lineHeight: 20,
    color: colors.text,
  },
  moreBtn: {
    alignSelf: 'flex-end',
    marginTop: 6,
  },
  moreBtnText: {
    fontSize: 11,
    color: TRAVEL_COLORS.primaryDark,
  },
  noContentText: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
  },
  emptyBox: {
    alignItems: 'center',
    backgroundColor: TRAVEL_COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    paddingVertical: 32,
    paddingHorizontal: 16,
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
  emptyCta: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: TRAVEL_COLORS.primary,
  },
  emptyCtaText: {
    fontSize: 12,
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
  },
})
