import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { PixelPet } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { MYPAGE_COLORS } from './mypageMock.js'
import {
  daysBetweenDates,
  formatAlbumDateFull,
  formatAlbumDateShort,
  getPetStageMeta,
  summarizePetAlbum,
} from './petAlbumData.js'

/**
 * 1년 서재 — 펫 성장 앨범 화면 (DL-80, 5-2-3).
 * - 경험치에 따라 달라지는 5단계 성장(알 → 아기 → 어린이 → 청소년 → 성체)의
 *   도달 날짜와 각 단계별 펫 모습을 앨범 카드로 모아본다.
 */
export default function PetGrowthAlbumModal({
  visible,
  album,
  loading = false,
  error = null,
  onRetry,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const [selectedLevel, setSelectedLevel] = useState(null)

  useEffect(() => {
    if (!visible) {
      setSelectedLevel(null)
    }
  }, [visible])

  const stages = album?.stages ?? []
  const petKind = album?.petKind ?? 'HAM'
  const petName = album?.petName ?? '우리 펫'

  const summary = useMemo(() => summarizePetAlbum(album), [album])
  const currentStage = getPetStageMeta(summary.currentLevel)

  const selectedIndex = useMemo(
    () => (selectedLevel != null ? stages.findIndex((s) => s.level === selectedLevel) : -1),
    [stages, selectedLevel],
  )
  const selectedItem = selectedIndex >= 0 ? stages[selectedIndex] : null
  const selectedMeta = selectedItem ? getPetStageMeta(selectedItem.level) : null
  const selectedPrevDate = selectedIndex > 0 ? stages[selectedIndex - 1]?.reachedDate : null
  const selectedDaysDiff =
    selectedItem?.reachedDate && selectedPrevDate
      ? daysBetweenDates(selectedPrevDate, selectedItem.reachedDate)
      : null

  const handleRequestClose = () => {
    if (selectedItem) {
      setSelectedLevel(null)
      return
    }
    onClose?.()
  }

  const handleStep = (delta) => {
    if (selectedIndex < 0) return
    const nextIdx = selectedIndex + delta
    if (nextIdx < 0 || nextIdx >= stages.length) return
    setSelectedLevel(stages[nextIdx].level)
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <View style={[styles.root, { paddingTop: insets.top }]}>
        {/* 상단 헤더 */}
        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="뒤로 가기"
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>펫 성장 앨범</Text>
            <Text style={styles.headerSub}>1년 서재 · {petName}의 성장 기록</Text>
          </View>
          <View
            style={[
              styles.stagePill,
              { backgroundColor: currentStage.bg, borderColor: currentStage.border },
            ]}
          >
            <Text style={[styles.stagePillText, { color: currentStage.accent }]}>
              Lv.{currentStage.level} {currentStage.label}
            </Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 20 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {loading ? (
            <View style={styles.stateCard}>
              <ActivityIndicator size="small" color={MYPAGE_COLORS.primary} />
              <Text style={styles.stateText}>펫 성장 기록을 불러오는 중...</Text>
            </View>
          ) : null}
          {error ? (
            <View style={styles.stateCard}>
              <Text style={styles.stateText}>{error}</Text>
              {onRetry ? (
                <Pressable
                  onPress={onRetry}
                  style={({ pressed }) => [styles.stateRetryBtn, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <Text style={styles.stateRetryText}>다시 불러오기</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          {/* 성장 요약 헤더 카드 */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryTopRow}>
              <View style={styles.summaryTextWrap}>
                <Text style={styles.summaryPetTitle}>{petName}의 성장 여정</Text>
                <Text style={styles.summarySub}>
                  {summary.firstMetDate
                    ? `${formatAlbumDateFull(summary.firstMetDate)} 처음 만남`
                    : '아직 첫 만남 전이에요'}
                </Text>
              </View>
              <Text style={styles.summaryCountText}>
                {summary.reachedCount} / {summary.totalStages} 단계
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${summary.percent}%` }]} />
            </View>

            {/* 5단계 미니 타임라인 한 줄 */}
            <View style={styles.miniTimelineRow}>
              {stages.map((item) => {
                const meta = getPetStageMeta(item.level)
                const reached = Boolean(item.reachedDate)
                return (
                  <Pressable
                    key={`mini-${item.level}`}
                    onPress={() => setSelectedLevel(item.level)}
                    style={({ pressed }) => [styles.miniTimelineItem, pressed && styles.pressed]}
                  >
                    <View
                      style={[
                        styles.miniDot,
                        reached
                          ? { backgroundColor: meta.accent, borderColor: meta.border }
                          : styles.miniDotLocked,
                      ]}
                    />
                    <Text
                      style={[
                        styles.miniLabel,
                        reached ? { color: colors.text } : styles.miniLabelLocked,
                      ]}
                    >
                      {meta.label}
                    </Text>
                    <Text style={styles.miniDate}>
                      {reached ? formatAlbumDateShort(item.reachedDate) : '-'}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </View>

          {/* 5단계 성장 앨범 카드 그리드 (2열 폴라로이드) */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>단계별 성장 앨범</Text>
              <Text style={styles.sectionSub}>알 → 아기 → 어린이 → 청소년 → 성체</Text>
            </View>

            {stages.length === 0 ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyPetBox}>
                  <PixelPet pet={petKind} level={1} scale={3} />
                </View>
                <Text style={styles.emptyTitle}>아직 기록된 성장 앨범이 없어요</Text>
                <Text style={styles.emptySub}>
                  펫이 다음 단계로 자랄 때마다{'\n'}
                  성장 날짜와 모습이 이곳에 앨범으로 쌓여요!
                </Text>
              </View>
            ) : (
              <View style={styles.albumGrid}>
                {stages.map((item, idx) => {
                  const meta = getPetStageMeta(item.level)
                  const reached = Boolean(item.reachedDate)
                  const prevDate = idx > 0 ? stages[idx - 1]?.reachedDate : null
                  const diffDays = reached && prevDate ? daysBetweenDates(prevDate, item.reachedDate) : null

                  return (
                    <Pressable
                      key={`card-${item.level}`}
                      onPress={() => setSelectedLevel(item.level)}
                      style={({ pressed }) => [
                        styles.polaroidCard,
                        !reached && styles.polaroidCardLocked,
                        pressed && styles.pressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Lv.${item.level} ${meta.label} ${reached ? `${formatAlbumDateFull(item.reachedDate)} 도달` : '성장 중'}`}
                    >
                      {/* 카드 상단: 레벨 태그 + 도달 날짜 */}
                      <View style={styles.polaroidTopRow}>
                        <View
                          style={[
                            styles.levelBadge,
                            reached
                              ? { backgroundColor: meta.bg, borderColor: meta.border }
                              : styles.levelBadgeLocked,
                          ]}
                        >
                          <Text
                            style={[
                              styles.levelBadgeText,
                              reached ? { color: meta.accent } : styles.lockedText,
                            ]}
                          >
                            Lv.{item.level} {meta.label}
                          </Text>
                        </View>
                        <Text style={[styles.cardDateText, !reached && styles.lockedText]}>
                          {reached ? formatAlbumDateShort(item.reachedDate) : '성장 중'}
                        </Text>
                      </View>

                      {/* 폴라로이드 펫 모습 창 */}
                      <View
                        style={[
                          styles.polaroidPhotoBox,
                          reached
                            ? { backgroundColor: meta.bg, borderColor: meta.border }
                            : styles.polaroidPhotoBoxLocked,
                        ]}
                      >
                        {reached ? (
                          <PixelPet
                            pet={petKind}
                            level={item.level}
                            accessory={item.level > 1 ? item.accessory : null}
                            scale={3}
                          />
                        ) : (
                          <View style={styles.lockedSilhouette}>
                            <Text style={styles.lockedQuestion}>?</Text>
                          </View>
                        )}
                      </View>

                      {/* 도달 날짜 / 소요 일수 */}
                      <Text style={[styles.fullDateLabel, !reached && styles.lockedText]}>
                        {reached ? formatAlbumDateFull(item.reachedDate) : '아직 미도달'}
                      </Text>
                      <Text style={styles.diffCaption} numberOfLines={1}>
                        {!reached
                          ? '다음 성장을 기다리는 중'
                          : item.level === 1
                            ? '처음 만난 날'
                            : diffDays != null
                              ? `${diffDays}일 만에 성장`
                              : item.note}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            )}
          </View>

          <Text style={styles.footerHint}>
            성장 카드를 누르면 그 단계의 {petName} 모습을 크게 볼 수 있어요
          </Text>
        </ScrollView>

        {/* 단계별 성장 앨범 카드 확대 바텀시트 */}
        {selectedItem && selectedMeta ? (
          <View style={styles.detailOverlay}>
            <Pressable
              style={styles.fullFill}
              onPress={() => setSelectedLevel(null)}
              accessibilityLabel="성장 카드 닫기"
            />

            <View
              style={[
                styles.detailSheet,
                { paddingBottom: Math.max(insets.bottom, 16) + 12 },
              ]}
            >
              <View style={styles.detailHeaderRow}>
                <View style={styles.detailTitleWrap}>
                  <View
                    style={[
                      styles.stagePill,
                      selectedItem.reachedDate
                        ? { backgroundColor: selectedMeta.bg, borderColor: selectedMeta.border }
                        : styles.levelBadgeLocked,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stagePillText,
                        selectedItem.reachedDate
                          ? { color: selectedMeta.accent }
                          : styles.lockedText,
                      ]}
                    >
                      Lv.{selectedItem.level} {selectedMeta.label}
                    </Text>
                  </View>
                  <Text style={styles.detailStageTitle}>{petName}</Text>
                </View>

                <Pressable
                  onPress={() => setSelectedLevel(null)}
                  hitSlop={8}
                  style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="닫기"
                >
                  <Text style={styles.closeBtnText}>✕</Text>
                </Pressable>
              </View>

              {/* 대형 펫 폴라로이드 창 */}
              <View
                style={[
                  styles.detailPetStage,
                  selectedItem.reachedDate
                    ? { backgroundColor: selectedMeta.bg, borderColor: selectedMeta.border }
                    : styles.polaroidPhotoBoxLocked,
                ]}
              >
                {selectedItem.reachedDate ? (
                  <PixelPet
                    pet={petKind}
                    level={selectedItem.level}
                    accessory={selectedItem.level > 1 ? selectedItem.accessory : null}
                    scale={5}
                  />
                ) : (
                  <View style={styles.lockedSilhouetteLarge}>
                    <Text style={styles.lockedQuestionLarge}>?</Text>
                    <Text style={styles.lockedSubHint}>아직 만나지 못한 모습이에요</Text>
                  </View>
                )}
              </View>

              {/* 도달 날짜 & 한 줄 성장 기록 */}
              <View style={styles.detailInfoBox}>
                <View style={styles.detailDateRow}>
                  <Text style={styles.detailDateLabel}>도달 날짜</Text>
                  <Text style={styles.detailDateValue}>
                    {selectedItem.reachedDate
                      ? formatAlbumDateFull(selectedItem.reachedDate)
                      : '성장 중'}
                  </Text>
                </View>

                {selectedItem.reachedDate ? (
                  <View style={styles.detailDateRow}>
                    <Text style={styles.detailDateLabel}>성장 속도</Text>
                    <Text style={[styles.detailDateValue, { color: selectedMeta.accent }]}>
                      {selectedItem.level === 1
                        ? '첫 만남'
                        : selectedDaysDiff != null
                          ? `이전 단계에서 ${selectedDaysDiff}일 만에 도달`
                          : '성장 완료'}
                    </Text>
                  </View>
                ) : null}

                {selectedItem.note ? (
                  <Text style={styles.detailNote}>{selectedItem.note}</Text>
                ) : null}
              </View>

              {/* 이전 / 다음 단계 넘기기 */}
              <View style={styles.detailNavRow}>
                <Pressable
                  onPress={() => handleStep(-1)}
                  disabled={selectedIndex <= 0}
                  style={({ pressed }) => [
                    styles.navBtn,
                    selectedIndex <= 0 && styles.navBtnDisabled,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="이전 성장 단계"
                >
                  <Text
                    style={[
                      styles.navBtnText,
                      selectedIndex <= 0 && styles.navBtnTextDisabled,
                    ]}
                  >
                    ‹ 이전 단계
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => handleStep(1)}
                  disabled={selectedIndex >= stages.length - 1}
                  style={({ pressed }) => [
                    styles.navBtn,
                    selectedIndex >= stages.length - 1 && styles.navBtnDisabled,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="다음 성장 단계"
                >
                  <Text
                    style={[
                      styles.navBtnText,
                      selectedIndex >= stages.length - 1 && styles.navBtnTextDisabled,
                    ]}
                  >
                    다음 단계 ›
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}
      </View>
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
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 22,
    color: colors.text,
    lineHeight: 24,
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
  stagePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  stagePillText: {
    fontSize: 10,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 16,
  },
  summaryCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 14,
    gap: 12,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryTextWrap: {
    gap: 3,
  },
  summaryPetTitle: {
    fontSize: 14.5,
    color: colors.text,
  },
  summarySub: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  summaryCountText: {
    fontSize: 13,
    color: MYPAGE_COLORS.primaryDark,
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: '#ECE8DF',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: MYPAGE_COLORS.primary,
  },
  miniTimelineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  miniTimelineItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  miniDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 1.5,
  },
  miniDotLocked: {
    backgroundColor: '#E8E5DD',
    borderColor: '#D4D0C5',
  },
  miniLabel: {
    fontSize: 10,
  },
  miniLabelLocked: {
    color: '#A09B90',
  },
  miniDate: {
    fontSize: 8.5,
    color: MYPAGE_COLORS.textMuted,
  },
  section: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 13.5,
    color: colors.text,
  },
  sectionSub: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
  },
  albumGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  polaroidCard: {
    width: '48.4%',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 10,
    gap: 7,
  },
  polaroidCardLocked: {
    backgroundColor: '#F5F3EE',
    borderColor: '#E5E2DA',
  },
  polaroidTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  levelBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  levelBadgeLocked: {
    backgroundColor: '#ECE9E2',
    borderColor: '#DBD7CE',
  },
  levelBadgeText: {
    fontSize: 9.5,
  },
  lockedText: {
    color: '#9A968D',
  },
  cardDateText: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.textMuted,
  },
  polaroidPhotoBox: {
    height: 98,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  polaroidPhotoBoxLocked: {
    backgroundColor: '#ECEAE3',
    borderColor: '#DDD9CE',
    borderStyle: 'dashed',
  },
  lockedSilhouette: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E1DDD3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedQuestion: {
    fontSize: 18,
    color: '#9E9A90',
  },
  fullDateLabel: {
    fontSize: 12,
    color: colors.text,
  },
  diffCaption: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.textMuted,
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: MYPAGE_COLORS.border,
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 8,
  },
  emptyPetBox: {
    width: 78,
    height: 78,
    borderRadius: 20,
    backgroundColor: '#F4F1E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 13.5,
    color: colors.text,
  },
  emptySub: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 17,
  },
  footerHint: {
    textAlign: 'center',
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  // ---------- 확대 상세 바텀시트 ----------
  detailOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    backgroundColor: 'rgba(20, 16, 32, 0.54)',
    justifyContent: 'flex-end',
  },
  fullFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  detailSheet: {
    backgroundColor: MYPAGE_COLORS.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    paddingTop: 18,
    paddingHorizontal: 16,
    gap: 12,
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  detailHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailStageTitle: {
    fontSize: 16,
    color: colors.text,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 12,
    color: MYPAGE_COLORS.textMuted,
  },
  detailPetStage: {
    height: 148,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedSilhouetteLarge: {
    alignItems: 'center',
    gap: 6,
  },
  lockedQuestionLarge: {
    fontSize: 34,
    color: '#A39F95',
  },
  lockedSubHint: {
    fontSize: 11,
    color: '#9A968D',
  },
  detailInfoBox: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 13,
    gap: 8,
  },
  detailDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailDateLabel: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
  },
  detailDateValue: {
    fontSize: 12.5,
    color: colors.text,
  },
  detailNote: {
    fontSize: 12,
    color: colors.text2,
    lineHeight: 18,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: MYPAGE_COLORS.border,
  },
  detailNavRow: {
    flexDirection: 'row',
    gap: 10,
  },
  navBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
    alignItems: 'center',
  },
  navBtnDisabled: {
    borderColor: MYPAGE_COLORS.border,
    backgroundColor: '#F3F1EC',
  },
  navBtnText: {
    fontSize: 12.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  navBtnTextDisabled: {
    color: colors.faint,
  },
  pressed: {
    opacity: 0.78,
  },
  stateCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 14,
    alignItems: 'center',
    gap: 8,
  },
  stateText: {
    fontSize: 12,
    color: MYPAGE_COLORS.textMuted,
    textAlign: 'center',
  },
  stateRetryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: MYPAGE_COLORS.primary,
  },
  stateRetryText: {
    fontSize: 11.5,
    color: colors.white,
  },
})
