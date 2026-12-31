import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { PixelPet } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { MYPAGE_COLORS } from './mypageMock.js'
import {
  PET_STATUS_FILTERS,
  buildPetAlbumEntries,
  daysBetweenDates,
  filterPetAlbumEntries,
  formatAlbumDateFull,
  formatAlbumDateShort,
  getPetStageMeta,
  getPetStatusMeta,
  summarizePetAlbum,
  summarizePetCollection,
} from './petAlbumData.js'

/**
 * 1년 서재 — 다중 펫 성장 앨범 화면 (DL-80, DL-108).
 * - 1단계(목록): 처음 만난 순서(1호 → 2호 → ... → 현재 펫)로 모든 펫 카드를 한눈에 보여주고
 *   상태 배지(키우는 중 / 함께 사는 중 / 독립)를 함께 표시한다.
 * - 2단계(상세): 펫 카드를 선택하면 해당 펫의 알 → 아기 → 어린이 → 청소년 → 성체 5단계 성장 앨범으로 진입한다.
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
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedPetId, setSelectedPetId] = useState(null)
  const [selectedLevel, setSelectedLevel] = useState(null)

  useEffect(() => {
    if (!visible) {
      setStatusFilter('ALL')
      setSelectedPetId(null)
      setSelectedLevel(null)
    }
  }, [visible])

  const petEntries = useMemo(() => buildPetAlbumEntries(album), [album])
  const collection = useMemo(() => summarizePetCollection(petEntries), [petEntries])
  const filteredPetEntries = useMemo(
    () => filterPetAlbumEntries(petEntries, statusFilter),
    [petEntries, statusFilter],
  )
  const filterCounts = {
    ALL: collection.totalCount,
    GROWING: collection.growingCount,
    IN_ROOM: collection.inRoomCount,
    INDEPENDENT: collection.independentCount,
  }

  const activePet = useMemo(
    () => (selectedPetId ? petEntries.find((entry) => entry.id === selectedPetId) ?? null : null),
    [petEntries, selectedPetId],
  )

  const stages = activePet?.stages ?? []
  const petKind = activePet?.petKind ?? 'HAM'
  const petName = activePet?.petName ?? '우리 펫'
  const activeStatusMeta = activePet ? getPetStatusMeta(activePet.status) : null
  const activeSummary = useMemo(() => (activePet ? summarizePetAlbum(activePet) : null), [activePet])
  const currentStage = getPetStageMeta(activeSummary?.currentLevel ?? 1)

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

  const handleBackFromDetail = () => {
    setSelectedLevel(null)
    setSelectedPetId(null)
  }

  const handleRequestClose = () => {
    if (selectedItem) {
      setSelectedLevel(null)
      return
    }
    if (activePet) {
      handleBackFromDetail()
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

  const handleSelectPet = (entry) => {
    setSelectedLevel(null)
    setSelectedPetId(entry.id)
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
            onPress={activePet ? handleBackFromDetail : onClose}
            hitSlop={10}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={activePet ? '펫 목록으로 돌아가기' : '뒤로 가기'}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          {activePet ? (
            <>
              <View style={styles.headerCenter}>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  {activePet.order}호 · {petName}
                </Text>
                <Text style={styles.headerSub}>펫 성장 앨범 · Lv.{currentStage.level} {currentStage.label}</Text>
              </View>
              <View
                style={[
                  styles.stagePill,
                  {
                    backgroundColor: activeStatusMeta.bg,
                    borderColor: activeStatusMeta.border,
                  },
                ]}
              >
                <Text style={[styles.stagePillText, { color: activeStatusMeta.textColor }]}>
                  {activeStatusMeta.label}
                </Text>
              </View>
            </>
          ) : (
            <>
              <View style={styles.headerCenter}>
                <Text style={styles.headerTitle}>펫 성장 앨범</Text>
                <Text style={styles.headerSub}>1년 서재 · 함께한 펫 기록</Text>
              </View>
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>총 {collection.totalCount}마리</Text>
              </View>
            </>
          )}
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

          {/* ---------------- View 1: 펫 카드 목록 ---------------- */}
          {!activePet ? (
            <>
              {petEntries.length > 0 ? (
                <View style={styles.summaryCard}>
                  <View style={styles.summaryTopRow}>
                    <View style={styles.summaryTextWrap}>
                      <Text style={styles.summaryPetTitle}>우리의 펫 가족</Text>
                      <Text style={styles.summarySub}>
                        {collection.firstPetMetDate
                          ? `${formatAlbumDateFull(collection.firstPetMetDate)}부터 함께한 기록`
                          : '처음 만난 순서대로 쌓이는 펫 앨범'}
                      </Text>
                    </View>
                    <Text style={styles.summaryCountText}>{collection.totalCount}마리</Text>
                  </View>

                  <View style={styles.statusSummaryRow} accessibilityRole="tablist">
                    {PET_STATUS_FILTERS.map((item) => {
                      const active = statusFilter === item.key
                      const statusMeta = item.key === 'ALL' ? null : getPetStatusMeta(item.key)
                      return (
                        <Pressable
                          key={item.key}
                          onPress={() => setStatusFilter(item.key)}
                          style={({ pressed }) => [
                            styles.filterChip,
                            active
                              ? statusMeta
                                ? {
                                    backgroundColor: statusMeta.bg,
                                    borderColor: statusMeta.textColor,
                                  }
                                : styles.filterChipActiveAll
                              : styles.filterChipInactive,
                            pressed && styles.pressed,
                          ]}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={`${item.label} ${filterCounts[item.key]}마리`}
                        >
                          <Text
                            style={[
                              styles.filterChipText,
                              active
                                ? statusMeta
                                  ? { color: statusMeta.textColor }
                                  : styles.filterChipTextActiveAll
                                : styles.filterChipTextInactive,
                            ]}
                          >
                            {item.label} {filterCounts[item.key]}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>
                </View>
              ) : null}

              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>펫 앨범 목록</Text>
                  <Text style={styles.sectionSub}>처음 만난 순서 (1호 → 현재)</Text>
                </View>

                {petEntries.length === 0 && !loading ? (
                  <View style={styles.emptyCard}>
                    <View style={styles.emptyPetBox}>
                      <PixelPet pet="HAM" level={1} scale={3} />
                    </View>
                    <Text style={styles.emptyTitle}>아직 기록된 펫 앨범이 없어요</Text>
                    <Text style={styles.emptySub}>
                      우리 방에 알이 도착하고 자랄 때마다{'\n'}
                      펫별 성장 앨범이 순서대로 쌓여요!
                    </Text>
                  </View>
                ) : filteredPetEntries.length === 0 && !loading ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>
                      {statusFilter === 'IN_ROOM'
                        ? '아직 방에 함께 사는 펫이 없어요'
                        : statusFilter === 'INDEPENDENT'
                          ? '아직 독립한 펫이 없어요'
                          : '해당 상태의 펫이 없어요'}
                    </Text>
                    <Text style={styles.emptySub}>
                      {statusFilter === 'IN_ROOM'
                        ? '펫이 성체까지 자라고 새 알을 받으면\n방에 함께 사는 펫으로 여기에 기록돼요'
                        : statusFilter === 'INDEPENDENT'
                          ? '방이 가득 차서 펫을 독립시키면\n성장 기록이 이곳에 오래오래 남아요'
                          : '다른 상태 탭을 눌러 펫 기록을 확인해 보세요'}
                    </Text>
                    <Pressable
                      onPress={() => setStatusFilter('ALL')}
                      style={({ pressed }) => [styles.emptyFilterBtn, pressed && styles.pressed]}
                      accessibilityRole="button"
                    >
                      <Text style={styles.emptyFilterBtnText}>전체 펫 보기</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.albumGrid}>
                    {filteredPetEntries.map((entry) => {
                      const statusMeta = getPetStatusMeta(entry.status)
                      const stageMeta = getPetStageMeta(entry.currentLevel)
                      return (
                        <Pressable
                          key={entry.id}
                          onPress={() => handleSelectPet(entry)}
                          style={({ pressed }) => [
                            styles.petListCard,
                            entry.isCurrent && styles.petListCardCurrent,
                            pressed && styles.pressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`${entry.order}호 ${entry.petName}, ${statusMeta.label}, Lv.${entry.currentLevel} ${stageMeta.label}`}
                        >
                          {/* 카드 상단: N호 번호 + 상태 배지 */}
                          <View style={styles.polaroidTopRow}>
                            <View style={styles.orderBadge}>
                              <Text style={styles.orderBadgeText}>{entry.order}호</Text>
                            </View>
                            <View
                              style={[
                                styles.statusBadge,
                                {
                                  backgroundColor: statusMeta.bg,
                                  borderColor: statusMeta.border,
                                },
                              ]}
                            >
                              <Text style={[styles.statusBadgeText, { color: statusMeta.textColor }]}>
                                {statusMeta.label}
                              </Text>
                            </View>
                          </View>

                          {/* 픽셀 펫 대표 모습 (소품 없이 순수 성장 모습만 표시) */}
                          <View
                            style={[
                              styles.polaroidPhotoBox,
                              {
                                backgroundColor: stageMeta.bg,
                                borderColor: stageMeta.border,
                              },
                            ]}
                          >
                            <PixelPet
                              pet={entry.petKind}
                              level={entry.currentLevel}
                              scale={3}
                            />
                          </View>

                          {/* 이름 · 첫 만남 날짜 · 성장 단계 요약 */}
                          <View style={styles.petCardTextWrap}>
                            <Text style={styles.petCardName} numberOfLines={1}>
                              {entry.petName}
                            </Text>
                            <Text style={styles.petCardMeta} numberOfLines={1}>
                              {entry.firstMetDate
                                ? `${formatAlbumDateFull(entry.firstMetDate)} ~`
                                : '첫 만남 기록'}
                            </Text>
                            <View style={styles.petCardBottomRow}>
                              <Text style={[styles.petCardStage, { color: stageMeta.accent }]}>
                                Lv.{stageMeta.level} {stageMeta.label}
                              </Text>
                              <Text style={styles.petCardProgress}>
                                {entry.reachedCount}/{entry.totalStages}단계 ›
                              </Text>
                            </View>
                          </View>
                        </Pressable>
                      )
                    })}
                  </View>
                )}
              </View>

              {petEntries.length > 0 ? (
                <Text style={styles.footerHint}>
                  펫 카드를 누르면 알부터 성체까지 5단계 성장 기록을 볼 수 있어요
                </Text>
              ) : null}
            </>
          ) : (
            /* ---------------- View 2: 선택한 펫의 5단계 성장 앨범 상세 ---------------- */
            <>
              {/* 성장 요약 헤더 카드 */}
              <View style={styles.summaryCard}>
                <View style={styles.summaryTopRow}>
                  <View style={styles.summaryTextWrap}>
                    <Text style={styles.summaryPetTitle}>{petName}의 성장 여정</Text>
                    <Text style={styles.summarySub}>
                      {activeSummary?.firstMetDate
                        ? `${formatAlbumDateFull(activeSummary.firstMetDate)} 처음 만남`
                        : '아직 첫 만남 전이에요'}
                    </Text>
                  </View>
                  <Text style={styles.summaryCountText}>
                    {activeSummary?.reachedCount ?? 0} / {activeSummary?.totalStages ?? 5} 단계
                  </Text>
                </View>

                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${activeSummary?.percent ?? 0}%` }]} />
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
            </>
          )}
        </ScrollView>

        {/* 단계별 성장 앨범 카드 확대 바텀시트 */}
        {activePet && selectedItem && selectedMeta ? (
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
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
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
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
  },
  countPillText: {
    fontSize: 10,
    color: MYPAGE_COLORS.primaryDark,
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
  statusSummaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipActiveAll: {
    backgroundColor: MYPAGE_COLORS.primary,
    borderColor: MYPAGE_COLORS.primary,
  },
  filterChipInactive: {
    backgroundColor: MYPAGE_COLORS.bg,
    borderColor: MYPAGE_COLORS.border,
  },
  filterChipText: {
    fontSize: 10.5,
  },
  filterChipTextActiveAll: {
    color: colors.white,
  },
  filterChipTextInactive: {
    color: MYPAGE_COLORS.textMuted,
  },
  emptyFilterBtn: {
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
  },
  emptyFilterBtnText: {
    fontSize: 11,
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
  petListCard: {
    width: '48.4%',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 10,
    gap: 8,
  },
  petListCardCurrent: {
    borderColor: MYPAGE_COLORS.primaryBorder,
  },
  orderBadge: {
    paddingHorizontal: 6.5,
    paddingVertical: 2.5,
    borderRadius: 6,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
  },
  orderBadgeText: {
    fontSize: 9.5,
    color: colors.text2,
  },
  statusBadge: {
    paddingHorizontal: 6.5,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 9,
  },
  petCardTextWrap: {
    gap: 3,
  },
  petCardName: {
    fontSize: 13.5,
    color: colors.text,
  },
  petCardMeta: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.textMuted,
  },
  petCardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  petCardStage: {
    fontSize: 10,
  },
  petCardProgress: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.textMuted,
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
    marginTop: 2,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: MYPAGE_COLORS.border,
    fontSize: 11.5,
    color: colors.text2,
    lineHeight: 17,
  },
  detailNavRow: {
    flexDirection: 'row',
    gap: 8,
  },
  navBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnText: {
    fontSize: 12,
    color: colors.text,
  },
  navBtnTextDisabled: {
    color: MYPAGE_COLORS.textMuted,
  },
  stateCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  stateText: {
    fontSize: 11.5,
    color: MYPAGE_COLORS.textMuted,
  },
  stateRetryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: MYPAGE_COLORS.primary,
  },
  stateRetryText: {
    fontSize: 11,
    color: colors.white,
  },
  pressed: {
    opacity: 0.78,
  },
})
