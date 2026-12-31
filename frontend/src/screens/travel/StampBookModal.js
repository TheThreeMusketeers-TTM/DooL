import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Animated, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Rect } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { filterStampEntries, formatShortDate } from '../../utils/koreaMap.js'
import { TRAVEL_COLORS } from './travelMock.js'

const FILTERS = [
  { key: 'all', label: '전체' },
  { key: 'acquired', label: '획득' },
  { key: 'unacquired', label: '미획득' },
]

// 9×9 도트 스탬프 심볼 (획득 시 지역 컬러, 미획득 시 잠금 실루엣)
const PIXEL_ICONS = {
  tower: [
    '....#....',
    '....#....',
    '...###...',
    '...###...',
    '....#....',
    '...###...',
    '...###...',
    '..#####..',
    '.#######.',
  ],
  wave: [
    '.........',
    '..##..##.',
    '.#..##..#',
    '.........',
    '.##..##..',
    '#..##..##',
    '.........',
    '..#####..',
    '.........',
  ],
  castle: [
    '.#..#..#.',
    '.#######.',
    '..#####..',
    '..#.#.#..',
    '..#####..',
    '.#######.',
    '.###.###.',
    '.###.###.',
    '#########',
  ],
  sun: [
    '....#....',
    '.#..#..#.',
    '..#####..',
    '..#####..',
    '##.###.##',
    '..#####..',
    '..#####..',
    '.#..#..#.',
    '....#....',
  ],
  tree: [
    '....#....',
    '...###...',
    '..#####..',
    '...###...',
    '..#####..',
    '.#######.',
    '....#....',
    '....#....',
    '...###...',
  ],
  star: [
    '....#....',
    '....#....',
    '...###...',
    '#########',
    '.#######.',
    '..#####..',
    '.###.###.',
    '.##...##.',
    '.........',
  ],
  mountain: [
    '.........',
    '.....#...',
    '....###..',
    '..#.###..',
    '.#######.',
    '.#######.',
    '#########',
    '#########',
    '.........',
  ],
  lock: [
    '...###...',
    '..#...#..',
    '..#...#..',
    '.#######.',
    '.#######.',
    '.###.###.',
    '.###.###.',
    '.#######.',
    '.........',
  ],
}

function PixelStampIcon({ name, color, size = 27 }) {
  const grid = PIXEL_ICONS[name] ?? PIXEL_ICONS.star
  const rects = []
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] === '#') {
        rects.push(<Rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={color} />)
      }
    }
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 9 9">
      {rects}
    </Svg>
  )
}

/**
 * 지역 스탬프 도감 팝업 (DL-63, DL-86).
 * - 19개 지역(17개 시·도 + 울릉도 + 독도)의 획득/미획득 스탬프를 3열 도트 우표 그리드로 표시한다.
 * - 스탬프를 탭하거나 꾹 누르면 뒷배경이 어둡게 가라앉으며 스탬프 도장 자체가
 *   스프링 애니메이션으로 크게 튀어오르는 스포트라이트 확대 뷰가 열린다.
 */
export default function StampBookModal({
  visible,
  entries = [],
  visitedCount = 0,
  totalCount = 19,
  progressPercent = 0,
  loading = false,
  error = null,
  onRetry,
  selectedRegionCode,
  onSelectRegion,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const [filter, setFilter] = useState('all')
  const [focusedCode, setFocusedCode] = useState(null)

  const overlayOpacity = useRef(new Animated.Value(0)).current
  const stampScale = useRef(new Animated.Value(0.6)).current
  const stampTranslateY = useRef(new Animated.Value(20)).current
  const isClosingDetailRef = useRef(false)

  useEffect(() => {
    if (!visible) {
      setFocusedCode(null)
      overlayOpacity.setValue(0)
      stampScale.setValue(0.6)
      stampTranslateY.setValue(20)
      isClosingDetailRef.current = false
    }
  }, [visible, overlayOpacity, stampScale, stampTranslateY])

  const unacquiredCount = Math.max(0, totalCount - visitedCount)
  const filteredEntries = useMemo(() => filterStampEntries(entries, filter), [entries, filter])

  const focusedIndex = useMemo(
    () => (focusedCode ? filteredEntries.findIndex((e) => e.code === focusedCode) : -1),
    [filteredEntries, focusedCode],
  )
  const focusedEntry = focusedIndex >= 0
    ? filteredEntries[focusedIndex]
    : (focusedCode ? entries.find((e) => e.code === focusedCode) ?? null : null)

  const countByFilter = {
    all: totalCount,
    acquired: visitedCount,
    unacquired: unacquiredCount,
  }

  const animatePopIn = () => {
    isClosingDetailRef.current = false
    overlayOpacity.setValue(0)
    stampScale.setValue(0.58)
    stampTranslateY.setValue(22)
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(stampScale, {
        toValue: 1,
        friction: 6.5,
        tension: 95,
        useNativeDriver: true,
      }),
      Animated.spring(stampTranslateY, {
        toValue: 0,
        friction: 7,
        tension: 90,
        useNativeDriver: true,
      }),
    ]).start()
  }

  const animateStepBounce = () => {
    stampScale.setValue(0.86)
    Animated.spring(stampScale, {
      toValue: 1,
      friction: 6.5,
      tension: 110,
      useNativeDriver: true,
    }).start()
  }

  const handleOpenSpotlight = (entry) => {
    setFocusedCode(entry.code)
    animatePopIn()
  }

  const handleCloseSpotlight = () => {
    if (isClosingDetailRef.current) return
    isClosingDetailRef.current = true
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.timing(stampScale, {
        toValue: 0.78,
        duration: 140,
        useNativeDriver: true,
      }),
    ]).start(() => {
      isClosingDetailRef.current = false
      setFocusedCode(null)
    })
  }

  const handleGoToMapRegion = (entry) => {
    isClosingDetailRef.current = false
    setFocusedCode(null)
    onSelectRegion?.(entry.code)
    onClose?.()
  }

  const handleStepFocused = (delta) => {
    if (filteredEntries.length <= 1 || focusedIndex < 0) return
    const nextIdx = (focusedIndex + delta + filteredEntries.length) % filteredEntries.length
    setFocusedCode(filteredEntries[nextIdx].code)
    animateStepBounce()
  }

  const handleRequestClose = () => {
    if (focusedEntry) {
      handleCloseSpotlight()
      return
    }
    onClose?.()
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.fullFill} onPress={onClose} accessibilityLabel="스탬프 도감 닫기" />

        <View style={[styles.sheet, { marginTop: insets.top + 28, marginBottom: Math.max(insets.bottom, 16) + 16 }]}>
          {/* 헤더 */}
          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <View style={styles.titleRow}>
                <Text style={styles.title}>지역 스탬프 도감</Text>
                {loading ? <ActivityIndicator size="small" color={TRAVEL_COLORS.primary} /> : null}
              </View>
              <Text style={styles.subtitle}>
                {visitedCount} / {totalCount} 획득 · {progressPercent}% 달성
              </Text>
            </View>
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

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{error}</Text>
              {onRetry ? (
                <Pressable
                  onPress={onRetry}
                  style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <Text style={styles.retryBtnText}>다시 시도</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {/* 달성률 미니 바 */}
          <View style={styles.miniTrack}>
            <View style={[styles.miniFill, { width: `${Math.min(100, Math.max(0, progressPercent))}%` }]} />
          </View>

          {/* 필터 탭 */}
          <View style={styles.filterRow} accessibilityRole="tablist">
            {FILTERS.map((item) => {
              const active = filter === item.key
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setFilter(item.key)}
                  style={({ pressed }) => [
                    styles.filterTab,
                    active && styles.filterTabActive,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
                    {item.label} {countByFilter[item.key]}
                  </Text>
                </Pressable>
              )
            })}
          </View>

          {/* 스탬프 3열 그리드 */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.gridWrap}
            showsVerticalScrollIndicator={false}
          >
            {filteredEntries.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyTitle}>
                  {filter === 'acquired'
                    ? '아직 획득한 스탬프가 없어요'
                    : '모든 지역 스탬프를 모았어요!'}
                </Text>
                <Text style={styles.emptySub}>
                  {filter === 'acquired'
                    ? '지도에서 지역을 눌러 첫 여행 기록을 남겨보세요.'
                    : '대한민국 전국 발자취 100% 완주를 축하해요!'}
                </Text>
              </View>
            ) : (
              <View style={styles.grid}>
                {filteredEntries.map((entry) => {
                  const isSelected = entry.code === selectedRegionCode
                  return (
                    <Pressable
                      key={entry.code}
                      onPress={() => handleOpenSpotlight(entry)}
                      onLongPress={() => handleOpenSpotlight(entry)}
                      delayLongPress={220}
                      style={({ pressed }) => [
                        styles.stampCard,
                        entry.acquired ? styles.stampCardAcquired : styles.stampCardLocked,
                        isSelected && styles.stampCardSelected,
                        pressed && styles.pressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`${entry.name} 스탬프 ${entry.acquired ? `획득, 방문 ${entry.visitCount}회` : '미획득'}`}
                    >
                      {/* 우표 원형 도장 엠블럼 */}
                      <View
                        style={[
                          styles.sealOuter,
                          entry.acquired
                            ? { borderColor: entry.stampColor, backgroundColor: `${entry.stampColor}18` }
                            : styles.sealOuterLocked,
                        ]}
                      >
                        <View
                          style={[
                            styles.sealInner,
                            entry.acquired
                              ? { borderColor: `${entry.stampColor}88` }
                              : styles.sealInnerLocked,
                          ]}
                        >
                          <PixelStampIcon
                            name={entry.acquired ? entry.stampIcon : 'lock'}
                            color={entry.acquired ? entry.stampColor : '#B8B4AB'}
                            size={24}
                          />
                        </View>
                      </View>

                      <Text style={[styles.stampName, !entry.acquired && styles.stampNameLocked]}>
                        {entry.shortName}
                      </Text>
                      <Text style={styles.stampLandmark} numberOfLines={1}>
                        {entry.landmark}
                      </Text>

                      {entry.acquired ? (
                        <View style={styles.acquiredMeta}>
                          <View style={[styles.visitPill, { backgroundColor: `${entry.stampColor}20` }]}>
                            <Text style={[styles.visitPillText, { color: entry.stampColor }]}>
                              {entry.visitCount}회
                            </Text>
                          </View>
                          <Text style={styles.firstDateText}>
                            {formatShortDate(entry.firstVisitedDate)}
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.lockedMeta}>
                          <Text style={styles.lockedText}>미방문</Text>
                        </View>
                      )}
                    </Pressable>
                  )
                })}
              </View>
            )}
          </ScrollView>

          <Text style={styles.footerHint}>스탬프를 누르거나 꾹 누르면 크게 튀어올라요</Text>
        </View>

        {/* 스탬프 스포트라이트 확대 오버레이 (인스타그램 Peek & Pop 스타일) */}
        {focusedEntry ? (
          <Animated.View style={[styles.spotlightOverlay, { opacity: overlayOpacity }]}>
            <Pressable
              style={styles.fullFill}
              onPress={handleCloseSpotlight}
              accessibilityLabel="스탬프 확대 닫기"
            />

            <Animated.View
              pointerEvents="box-none"
              style={[
                styles.spotlightStage,
                {
                  transform: [{ scale: stampScale }, { translateY: stampTranslateY }],
                },
              ]}
            >
              {/* 상단 상태 알약 */}
              <View
                style={[
                  styles.spotlightPill,
                  focusedEntry.acquired
                    ? { backgroundColor: `${focusedEntry.stampColor}33`, borderColor: `${focusedEntry.stampColor}99` }
                    : styles.spotlightPillLocked,
                ]}
              >
                <Text style={styles.spotlightPillText}>
                  {focusedEntry.acquired ? 'STAMP CLEAR' : 'LOCKED STAMP'}
                </Text>
              </View>

              {/* 좌우 넘기기 + 초대형 도트 스탬프 메달 */}
              <View style={styles.spotlightRow} pointerEvents="box-none">
                {filteredEntries.length > 1 ? (
                  <Pressable
                    onPress={() => handleStepFocused(-1)}
                    hitSlop={14}
                    style={({ pressed }) => [styles.spotlightNavBtn, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel="이전 스탬프"
                  >
                    <Text style={styles.spotlightNavText}>‹</Text>
                  </Pressable>
                ) : (
                  <View style={styles.spotlightNavSpacer} />
                )}

                <View
                  style={[
                    styles.spotlightMedalHalo,
                    focusedEntry.acquired
                      ? { backgroundColor: `${focusedEntry.stampColor}28`, borderColor: `${focusedEntry.stampColor}66` }
                      : styles.spotlightMedalHaloLocked,
                  ]}
                >
                  <View
                    style={[
                      styles.spotlightMedalBody,
                      focusedEntry.acquired
                        ? { borderColor: focusedEntry.stampColor }
                        : styles.spotlightMedalBodyLocked,
                    ]}
                  >
                    <View
                      style={[
                        styles.spotlightMedalInner,
                        focusedEntry.acquired
                          ? { borderColor: `${focusedEntry.stampColor}88`, backgroundColor: `${focusedEntry.stampColor}14` }
                          : styles.spotlightMedalInnerLocked,
                      ]}
                    >
                      <PixelStampIcon
                        name={focusedEntry.acquired ? focusedEntry.stampIcon : 'lock'}
                        color={focusedEntry.acquired ? focusedEntry.stampColor : '#9E9A90'}
                        size={96}
                      />
                      <Text
                        style={[
                          styles.spotlightStampCode,
                          focusedEntry.acquired ? { color: focusedEntry.stampColor } : styles.spotlightStampCodeLocked,
                        ]}
                      >
                        DOOL · {focusedEntry.code}
                      </Text>
                    </View>
                  </View>
                </View>

                {filteredEntries.length > 1 ? (
                  <Pressable
                    onPress={() => handleStepFocused(1)}
                    hitSlop={14}
                    style={({ pressed }) => [styles.spotlightNavBtn, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel="다음 스탬프"
                  >
                    <Text style={styles.spotlightNavText}>›</Text>
                  </Pressable>
                ) : (
                  <View style={styles.spotlightNavSpacer} />
                )}
              </View>

              {/* 스탬프 아래 플로팅 캡션 */}
              <Text style={styles.spotlightName}>{focusedEntry.name}</Text>
              <Text style={styles.spotlightMeta}>
                {focusedEntry.acquired
                  ? `${focusedEntry.landmark} · ${focusedEntry.visitCount}회 방문 · 첫 방문 ${formatShortDate(focusedEntry.firstVisitedDate)}`
                  : `${focusedEntry.landmark} · 첫 여행 기록을 남기면 열려요`}
              </Text>

              {/* 지도에서 보기 미니멀 알약 버튼 */}
              <Pressable
                onPress={() => handleGoToMapRegion(focusedEntry)}
                style={({ pressed }) => [
                  styles.spotlightMapBtn,
                  focusedEntry.acquired && { backgroundColor: focusedEntry.stampColor },
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${focusedEntry.name} 지도에서 보기`}
              >
                <Text style={styles.spotlightMapBtnText}>지도에서 보기</Text>
              </Pressable>

              <Text style={styles.spotlightDismissHint}>바깥을 누르면 도감으로 돌아가요</Text>
            </Animated.View>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    position: 'relative',
    backgroundColor: 'rgba(26, 22, 38, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  fullFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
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
    marginBottom: 10,
  },
  headerTextWrap: {
    gap: 3,
  },
  title: {
    fontSize: 16,
    color: colors.text,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#FFF5F5',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F3C7C7',
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 11,
    color: '#A62D2D',
  },
  retryBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: TRAVEL_COLORS.primary,
  },
  retryBtnText: {
    fontSize: 10.5,
    color: colors.white,
  },
  subtitle: {
    fontSize: 11,
    color: TRAVEL_COLORS.primaryDark,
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
  miniTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: '#E9E6DF',
    overflow: 'hidden',
    marginBottom: 12,
  },
  miniFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: TRAVEL_COLORS.primary,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  filterTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    backgroundColor: TRAVEL_COLORS.card,
  },
  filterTabActive: {
    backgroundColor: TRAVEL_COLORS.primary,
    borderColor: TRAVEL_COLORS.primaryDark,
  },
  filterText: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
  },
  filterTextActive: {
    color: colors.white,
  },
  scroll: {
    flex: 1,
  },
  gridWrap: {
    paddingBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  stampCard: {
    width: '31.5%',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  stampCardAcquired: {
    backgroundColor: TRAVEL_COLORS.card,
    borderColor: TRAVEL_COLORS.border,
  },
  stampCardLocked: {
    backgroundColor: '#F2F0EB',
    borderColor: '#E5E2DA',
  },
  stampCardSelected: {
    borderColor: TRAVEL_COLORS.primary,
    borderWidth: 1.8,
  },
  sealOuter: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  sealOuterLocked: {
    borderColor: '#CCC8BE',
    backgroundColor: '#E9E6DF',
  },
  sealInner: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealInnerLocked: {
    borderColor: '#D6D2C8',
  },
  stampName: {
    fontSize: 12,
    color: colors.text,
  },
  stampNameLocked: {
    color: '#959188',
  },
  stampLandmark: {
    fontSize: 9,
    color: TRAVEL_COLORS.textMuted,
    marginTop: 2,
  },
  acquiredMeta: {
    alignItems: 'center',
    marginTop: 6,
    gap: 3,
  },
  visitPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 999,
  },
  visitPillText: {
    fontSize: 9,
  },
  firstDateText: {
    fontSize: 8.5,
    color: TRAVEL_COLORS.textMuted,
  },
  lockedMeta: {
    marginTop: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#E6E3DC',
  },
  lockedText: {
    fontSize: 9,
    color: '#9A968D',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 40,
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
    lineHeight: 17,
  },
  footerHint: {
    textAlign: 'center',
    fontSize: 10,
    color: TRAVEL_COLORS.textMuted,
    marginTop: 8,
  },
  // ---------- 스포트라이트 확대 오버레이 (DL-86) ----------
  spotlightOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    elevation: 30,
    backgroundColor: 'rgba(16, 13, 28, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  spotlightStage: {
    width: '100%',
    alignItems: 'center',
  },
  spotlightPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 18,
  },
  spotlightPillLocked: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  spotlightPillText: {
    fontSize: 10.5,
    color: colors.white,
    letterSpacing: 1.1,
  },
  spotlightRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 330,
  },
  spotlightNavBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.26)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotlightNavText: {
    fontSize: 22,
    color: colors.white,
    lineHeight: 24,
  },
  spotlightNavSpacer: {
    width: 38,
  },
  spotlightMedalHalo: {
    width: 222,
    height: 222,
    borderRadius: 111,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 14,
  },
  spotlightMedalHaloLocked: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  spotlightMedalBody: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#FFFDF9',
    borderWidth: 3,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-4deg' }],
  },
  spotlightMedalBodyLocked: {
    backgroundColor: '#EFEDE7',
    borderColor: '#BEB9AE',
  },
  spotlightMedalInner: {
    width: 176,
    height: 176,
    borderRadius: 88,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  spotlightMedalInnerLocked: {
    borderColor: '#D4D0C7',
    backgroundColor: '#E7E4DC',
  },
  spotlightStampCode: {
    fontSize: 10,
    letterSpacing: 1.4,
  },
  spotlightStampCodeLocked: {
    color: '#959188',
  },
  spotlightName: {
    marginTop: 22,
    fontSize: 21,
    color: colors.white,
    letterSpacing: 0.4,
  },
  spotlightMeta: {
    marginTop: 6,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.82)',
    textAlign: 'center',
  },
  spotlightMapBtn: {
    marginTop: 22,
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: TRAVEL_COLORS.primary,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  spotlightMapBtnText: {
    fontSize: 13,
    color: colors.white,
  },
  spotlightDismissHint: {
    marginTop: 14,
    fontSize: 10.5,
    color: 'rgba(255, 255, 255, 0.55)',
  },
  pressed: {
    opacity: 0.78,
  },
})
