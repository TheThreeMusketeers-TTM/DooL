import { useMemo, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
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
 * 지역 스탬프 도감 팝업 (DL-63).
 * - 19개 지역(17개 시·도 + 울릉도 + 독도)의 획득/미획득 스탬프를 3열 도트 우표 그리드로 표시한다.
 * - 스탬프를 탭하면 팝업이 닫히고 지도의 해당 지역으로 즉시 포커스가 이동한다.
 */
export default function StampBookModal({
  visible,
  entries = [],
  visitedCount = 0,
  totalCount = 19,
  progressPercent = 0,
  selectedRegionCode,
  onSelectRegion,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const [filter, setFilter] = useState('all')

  const unacquiredCount = Math.max(0, totalCount - visitedCount)
  const filteredEntries = useMemo(() => filterStampEntries(entries, filter), [entries, filter])

  const countByFilter = {
    all: totalCount,
    acquired: visitedCount,
    unacquired: unacquiredCount,
  }

  const handlePressStamp = (entry) => {
    onSelectRegion?.(entry.code)
    onClose?.()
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
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="스탬프 도감 닫기" />

        <View style={[styles.sheet, { marginTop: insets.top + 28, marginBottom: Math.max(insets.bottom, 16) + 16 }]}>
          {/* 헤더 */}
          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title}>지역 스탬프 도감</Text>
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
                      onPress={() => handlePressStamp(entry)}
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

          <Text style={styles.footerHint}>스탬프를 누르면 지도의 해당 지역으로 이동해요</Text>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 22, 38, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 16,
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
  pressed: {
    opacity: 0.78,
  },
})
