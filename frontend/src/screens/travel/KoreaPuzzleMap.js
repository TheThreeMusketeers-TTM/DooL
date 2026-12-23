import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Svg, { Defs, G, Path, Pattern, Rect, Text as SvgText } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { FONT_FAMILY } from '../../theme/fonts.js'
import { KOREA_REGIONS, MAP_CELL_SIZE, MAP_VIEWBOX } from '../../utils/koreaMap.js'
import { TRAVEL_COLORS } from './travelMock.js'

const ASPECT_RATIO = MAP_VIEWBOX.width / MAP_VIEWBOX.height

// 작은 광역시는 글자 크기를 미세하게 조정해 경계 안에 깔끔하게 맞춘다
const COMPACT_LABEL_CODES = new Set(['SEOUL', 'INCHEON', 'SEJONG', 'DAEJEON', 'GWANGJU', 'DAEGU', 'ULSAN', 'BUSAN'])

/**
 * 대한민국 17개 행정구역(시/도) 도트 퍼즐 맵 (DL-61).
 * - SVG 직교 계단 폴리곤으로 픽셀 퍼즐 맵을 렌더링하고 각 시/도 탭 선택을 지원한다.
 * - 작은 광역시도 편하게 고를 수 있도록 하단 17개 지역 퀵 선택 칩을 함께 제공한다.
 */
export default function KoreaPuzzleMap({
  selectedRegionCode,
  regionSummaryMap = {},
  onSelectRegion,
}) {
  // 선택된 지역은 가장 위에 다시 그려 테두리가 인접 시/도에 가려지지 않도록 한다
  const orderedRegions = [...KOREA_REGIONS].sort((a, b) => {
    if (a.code === selectedRegionCode) return 1
    if (b.code === selectedRegionCode) return -1
    return 0
  })

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>대한민국 발자취 지도</Text>
        <Text style={styles.cardHint}>지역을 눌러 기록을 확인해요</Text>
      </View>

      <View style={styles.mapFrame}>
        <Svg
          width="100%"
          style={styles.svg}
          viewBox={`-6 -6 ${MAP_VIEWBOX.width + 12} ${MAP_VIEWBOX.height + 12}`}
          accessibilityLabel="대한민국 17개 시·도 도트 퍼즐 지도"
        >
          <Defs>
            <Pattern
              id="dotSeaGrid"
              width={MAP_CELL_SIZE}
              height={MAP_CELL_SIZE}
              patternUnits="userSpaceOnUse"
            >
              <Rect x={0} y={0} width={MAP_CELL_SIZE} height={MAP_CELL_SIZE} fill={TRAVEL_COLORS.seaBg} />
              <Rect x={0} y={0} width={1} height={1} fill={TRAVEL_COLORS.seaGrid} />
            </Pattern>
          </Defs>

          {/* 도트 바다 배경 */}
          <Rect
            x={-6}
            y={-6}
            width={MAP_VIEWBOX.width + 12}
            height={MAP_VIEWBOX.height + 12}
            rx={10}
            fill="url(#dotSeaGrid)"
          />

          {/* 울릉도·독도 도트 포인트 (탭 시 경북 선택) */}
          <G onPress={() => onSelectRegion?.('GYEONGBUK')}>
            <Rect
              x={244}
              y={104}
              width={6}
              height={6}
              fill={regionSummaryMap.GYEONGBUK?.visited ? TRAVEL_COLORS.visitedFill : TRAVEL_COLORS.unvisitedFill}
              stroke={selectedRegionCode === 'GYEONGBUK' ? TRAVEL_COLORS.selectedStroke : TRAVEL_COLORS.unvisitedStroke}
              strokeWidth={1.2}
            />
            <Rect
              x={254}
              y={109}
              width={4}
              height={4}
              fill={regionSummaryMap.GYEONGBUK?.visited ? TRAVEL_COLORS.visitedFill : TRAVEL_COLORS.unvisitedFill}
              stroke={selectedRegionCode === 'GYEONGBUK' ? TRAVEL_COLORS.selectedStroke : TRAVEL_COLORS.unvisitedStroke}
              strokeWidth={1}
            />
          </G>

          {/* 17개 시·도 퍼즐 조각 */}
          {orderedRegions.map((region) => {
            const summary = regionSummaryMap[region.code]
            const visited = Boolean(summary?.visited)
            const selected = region.code === selectedRegionCode
            const visitCount = summary?.visitCount ?? 0

            const fill = visited
              ? visitCount >= 2
                ? TRAVEL_COLORS.visitedFillStrong
                : TRAVEL_COLORS.visitedFill
              : TRAVEL_COLORS.unvisitedFill

            const stroke = selected
              ? TRAVEL_COLORS.selectedStroke
              : visited
                ? TRAVEL_COLORS.visitedStroke
                : TRAVEL_COLORS.unvisitedStroke

            const strokeWidth = selected ? 2.4 : 1.1

            return (
              <G key={region.code} onPress={() => onSelectRegion?.(region.code)}>
                <Path
                  d={region.path}
                  fill={fill}
                  fillRule="evenodd"
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeLinejoin="miter"
                />
              </G>
            )
          })}

          {/* 17개 시·도 라벨 (항상 퍼즐 위에 선명하게 표시) */}
          {KOREA_REGIONS.map((region) => {
            const summary = regionSummaryMap[region.code]
            const visited = Boolean(summary?.visited)
            const selected = region.code === selectedRegionCode
            const compact = COMPACT_LABEL_CODES.has(region.code)
            const textColor = selected
              ? TRAVEL_COLORS.primaryDark
              : visited
                ? '#3B2E72'
                : '#6F6B63'

            return (
              <G key={`label-${region.code}`} onPress={() => onSelectRegion?.(region.code)}>
                {visited && (
                  <Rect
                    x={region.labelPos.x - 2}
                    y={region.labelPos.y - (compact ? 10.5 : 12)}
                    width={4}
                    height={4}
                    fill={selected ? TRAVEL_COLORS.accentPink : TRAVEL_COLORS.primaryDark}
                  />
                )}
                <SvgText
                  x={region.labelPos.x}
                  y={region.labelPos.y + 3}
                  textAnchor="middle"
                  fontFamily={FONT_FAMILY}
                  fontSize={compact ? 7.5 : 8.5}
                  fill={textColor}
                >
                  {region.shortName}
                </SvgText>
              </G>
            )
          })}
        </Svg>
      </View>

      {/* 범례 */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: TRAVEL_COLORS.visitedFill, borderColor: TRAVEL_COLORS.primaryBorder }]} />
          <Text style={styles.legendText}>방문한 지역</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: TRAVEL_COLORS.unvisitedFill, borderColor: TRAVEL_COLORS.unvisitedStroke }]} />
          <Text style={styles.legendText}>미방문</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: TRAVEL_COLORS.primarySoft, borderColor: TRAVEL_COLORS.selectedStroke, borderWidth: 1.8 }]} />
          <Text style={styles.legendText}>선택됨</Text>
        </View>
      </View>

      {/* 작은 광역시도 쉽게 고를 수 있는 17개 시·도 퀵 선택 바 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {KOREA_REGIONS.map((region) => {
          const visited = Boolean(regionSummaryMap[region.code]?.visited)
          const selected = region.code === selectedRegionCode
          return (
            <Pressable
              key={region.code}
              onPress={() => onSelectRegion?.(region.code)}
              style={({ pressed }) => [
                styles.chip,
                visited && styles.chipVisited,
                selected && styles.chipSelected,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${region.name} 선택`}
            >
              <View
                style={[
                  styles.chipDot,
                  { backgroundColor: visited ? TRAVEL_COLORS.primary : TRAVEL_COLORS.unvisitedStroke },
                  selected && { backgroundColor: colors.white },
                ]}
              />
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {region.shortName}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: TRAVEL_COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 13,
    color: colors.text,
  },
  cardHint: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
  },
  mapFrame: {
    width: '100%',
    aspectRatio: ASPECT_RATIO,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.seaGrid,
    backgroundColor: TRAVEL_COLORS.seaBg,
  },
  svg: {
    flex: 1,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginTop: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendSwatch: {
    width: 11,
    height: 11,
    borderRadius: 3,
    borderWidth: 1,
  },
  legendText: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
  },
  chipRow: {
    paddingTop: 12,
    gap: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    backgroundColor: TRAVEL_COLORS.bg,
  },
  chipVisited: {
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  chipSelected: {
    backgroundColor: TRAVEL_COLORS.primary,
    borderColor: TRAVEL_COLORS.primaryDark,
  },
  chipDot: {
    width: 6,
    height: 6,
    borderRadius: 1,
  },
  chipText: {
    fontSize: 11,
    color: colors.text,
  },
  chipTextSelected: {
    color: colors.white,
  },
  pressed: {
    opacity: 0.78,
  },
})
