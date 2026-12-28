import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Svg, {
  ClipPath,
  Defs,
  G,
  Image as SvgImage,
  Path,
  Pattern,
  Rect,
  Text as SvgText,
} from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { FONT_FAMILY } from '../../theme/fonts.js'
import {
  GRASS_LEVELS,
  KOREA_REGIONS,
  MAP_CELL_SIZE,
  MAP_VIEWBOX,
  getGrassLevel,
} from '../../utils/koreaMap.js'
import { MAP_VIEW_MODES, TRAVEL_COLORS } from './travelMock.js'

const VIEWBOX_PAD_X = 6
const VIEWBOX_PAD_Y = 6
const VIEWBOX_WIDTH = MAP_VIEWBOX.width + VIEWBOX_PAD_X * 2
const VIEWBOX_HEIGHT = MAP_VIEWBOX.height + VIEWBOX_PAD_Y * 2
const ASPECT_RATIO = VIEWBOX_WIDTH / VIEWBOX_HEIGHT

// 작은 광역시·도서 지역은 글자 크기를 미세하게 조정해 경계 안에 깔끔하게 맞춘다
const COMPACT_LABEL_CODES = new Set([
  'SEOUL',
  'INCHEON',
  'SEJONG',
  'DAEJEON',
  'GWANGJU',
  'DAEGU',
  'ULSAN',
  'BUSAN',
  'ULLEUNG',
  'DOKDO',
])

const GRASS_HELP_DESCRIPTIONS = {
  0: '아직 방문하지 않은 지역',
  1: '첫 발자취를 남긴 지역',
  2: '여러 번 함께 찾은 지역',
  3: '자주 다녀온 단골 여행지',
  4: '우리만의 최애 여행지',
}

const PHOTO_HELP_ITEMS = [
  {
    key: 'visited',
    label: '대표 사진 · 방문',
    desc: '방문한 지역은 대표 사진으로 채워져요 (사진이 없으면 연보라색)',
    swatchStyle: { backgroundColor: TRAVEL_COLORS.visitedFill, borderColor: TRAVEL_COLORS.primaryBorder },
  },
  {
    key: 'unvisited',
    label: '미방문',
    desc: '아직 여행 기록이 없는 지역이에요',
    swatchStyle: { backgroundColor: TRAVEL_COLORS.unvisitedFill, borderColor: TRAVEL_COLORS.unvisitedStroke },
  },
  {
    key: 'selected',
    label: '선택됨',
    desc: '현재 선택한 지역에 진한 테두리가 표시돼요',
    swatchStyle: { backgroundColor: TRAVEL_COLORS.primarySoft, borderColor: TRAVEL_COLORS.selectedStroke, borderWidth: 1.8 },
  },
]

/**
 * 대한민국 17개 행정구역(시/도) 도트 퍼즐 맵 (DL-61, DL-62, DL-107).
 * - 포토 뷰: 방문한 시/도 퍼즐 영역 안에 해당 지역의 대표 사진을 ClipPath로 렌더링 (로딩 실패 시 안전 폴백)
 * - 잔디 뷰: 방문 횟수(0 / 1~2 / 3~5 / 6~9 / 10+)에 따른 GitHub 잔디 스타일 5단계 보라 그라데이션
 * - 도움말(?): 제목 옆 ? 버튼으로 현재 뷰 모드의 범례와 사용 안내 팝업을 표시한다
 */
export default function KoreaPuzzleMap({
  viewMode = 'photo',
  onChangeViewMode,
  selectedRegionCode,
  regionSummaryMap = {},
  onSelectRegion,
}) {
  // 사진 로딩 실패 시 깨진 이미지 대신 안전하게 기본 방문 배경으로 폴백한다
  const [failedUrls, setFailedUrls] = useState({})
  const [helpOpen, setHelpOpen] = useState(false)

  // 대표 사진 URL이 바뀌면 실패 상태를 자연스럽게 다시 시도할 수 있게 URL 키로 관리한다
  const markUrlFailed = (url) => {
    if (!url) return
    setFailedUrls((cur) => (cur[url] ? cur : { ...cur, [url]: true }))
  }

  const isPhotoMode = viewMode === 'photo'
  const selectedRegion = KOREA_REGIONS.find((r) => r.code === selectedRegionCode) ?? null

  return (
    <View style={styles.card}>
      {/* 상단 제목 + ? 도움말 버튼 + 포토 뷰 / 잔디 뷰 세그먼트 토글 */}
      <View style={styles.cardHeader}>
        <View style={styles.titleBlock}>
          <View style={styles.titleRow}>
            <Text style={styles.cardTitle}>대한민국 발자취 지도</Text>
            <Pressable
              onPress={() => setHelpOpen(true)}
              hitSlop={10}
              style={({ pressed }) => [styles.helpBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`${isPhotoMode ? '포토 뷰' : '잔디 뷰'} 도움말 보기`}
            >
              <Text style={styles.helpBtnText}>?</Text>
            </Pressable>
          </View>
          <Text style={styles.cardHint}>
            {isPhotoMode ? '지역별 대표 사진으로 채워져요' : '방문할수록 보라색이 진해져요'}
          </Text>
        </View>

        <View style={styles.segmentWrap} accessibilityRole="tablist">
          {MAP_VIEW_MODES.map((mode) => {
            const active = viewMode === mode.key
            return (
              <Pressable
                key={mode.key}
                onPress={() => onChangeViewMode?.(mode.key)}
                style={({ pressed }) => [
                  styles.segmentBtn,
                  active && styles.segmentBtnActive,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${mode.label}로 전환`}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {mode.label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <View style={styles.mapFrame}>
        <Svg
          width="100%"
          style={styles.svg}
          viewBox={`${-VIEWBOX_PAD_X} ${-VIEWBOX_PAD_Y} ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
          accessibilityLabel={`대한민국 17개 시·도 도트 퍼즐 지도 (${isPhotoMode ? '포토 뷰' : '잔디 뷰'})`}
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

            {KOREA_REGIONS.map((region) => (
              <ClipPath key={`clip-${region.code}`} id={`clip-${region.code}`}>
                <Path d={region.path} clipRule="evenodd" />
              </ClipPath>
            ))}
          </Defs>

          {/* 도트 바다 배경 */}
          <Rect
            x={-VIEWBOX_PAD_X}
            y={-VIEWBOX_PAD_Y}
            width={VIEWBOX_WIDTH}
            height={VIEWBOX_HEIGHT}
            rx={10}
            fill="url(#dotSeaGrid)"
          />

          {/* 19개 지역(17개 시·도 + 울릉도·독도) 퍼즐 조각 채우기 (포토 뷰 클리핑 vs 5단계 잔디 뷰) */}
          {KOREA_REGIONS.map((region) => {
            const summary = regionSummaryMap[region.code]
            const visited = Boolean(summary?.visited)
            const visitCount = summary?.visitCount ?? 0
            const grass = getGrassLevel(visitCount)
            const coverUrl = summary?.coverPhotoUrl ?? null
            const showPhoto = isPhotoMode && visited && Boolean(coverUrl) && !failedUrls[coverUrl]

            const fill = isPhotoMode
              ? visited
                ? TRAVEL_COLORS.visitedFill
                : TRAVEL_COLORS.unvisitedFill
              : grass.fill

            const stroke = visited ? TRAVEL_COLORS.visitedStroke : TRAVEL_COLORS.unvisitedStroke

            return (
              <G key={region.code} onPress={() => onSelectRegion?.(region.code)}>
                {showPhoto ? (
                  <>
                    <G clipPath={`url(#clip-${region.code})`}>
                      {/* 사진 로딩 중/실패 시에도 빈 구멍이 보이지 않도록 기본 배경을 먼저 깐다 */}
                      <Path d={region.path} fill={TRAVEL_COLORS.visitedFill} fillRule="evenodd" />
                      <SvgImage
                        href={{ uri: coverUrl }}
                        x={region.bbox.x}
                        y={region.bbox.y}
                        width={region.bbox.width}
                        height={region.bbox.height}
                        preserveAspectRatio="xMidYMid slice"
                        onError={() => markUrlFailed(coverUrl)}
                      />
                      <Rect
                        x={region.bbox.x}
                        y={region.bbox.y}
                        width={region.bbox.width}
                        height={region.bbox.height}
                        fill={TRAVEL_COLORS.photoScrim}
                      />
                    </G>
                    <Path
                      d={region.path}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={1.2}
                      strokeLinejoin="miter"
                    />
                  </>
                ) : (
                  <Path
                    d={region.path}
                    fill={fill}
                    fillRule="evenodd"
                    stroke={stroke}
                    strokeWidth={1.1}
                    strokeLinejoin="miter"
                  />
                )}
              </G>
            )
          })}

          {/* 선택된 지역 테두리 하이라이트 (항상 다른 시/도 경계선보다 위에 선명하게 표시) */}
          {selectedRegion && (
            <Path
              d={selectedRegion.path}
              fill="none"
              stroke={TRAVEL_COLORS.selectedStroke}
              strokeWidth={2.5}
              strokeLinejoin="miter"
              pointerEvents="none"
            />
          )}

          {/* 17개 시·도 라벨 */}
          {KOREA_REGIONS.map((region) => {
            const summary = regionSummaryMap[region.code]
            const visited = Boolean(summary?.visited)
            const selected = region.code === selectedRegionCode
            const visitCount = summary?.visitCount ?? 0
            const grass = getGrassLevel(visitCount)
            const coverUrl = summary?.coverPhotoUrl ?? null
            const hasPhotoOverlay = isPhotoMode && visited && Boolean(coverUrl) && !failedUrls[coverUrl]
            const compact = COMPACT_LABEL_CODES.has(region.code)
            const fontSize = compact ? 7.5 : 8.5

            const lightLabel = hasPhotoOverlay || (!isPhotoMode && grass.isDark)
            const textColor = lightLabel
              ? '#FFFFFF'
              : selected
                ? TRAVEL_COLORS.primaryDark
                : isPhotoMode
                  ? visited
                    ? '#3B2E72'
                    : '#6F6B63'
                  : grass.textColor

            const dotColor = selected
              ? TRAVEL_COLORS.accentPink
              : lightLabel
                ? '#FFE8F0'
                : TRAVEL_COLORS.primaryDark

            return (
              <G key={`label-${region.code}`} onPress={() => onSelectRegion?.(region.code)}>
                {visited && (
                  <Rect
                    x={region.labelPos.x - 2}
                    y={region.labelPos.y - (compact ? 10.5 : 12)}
                    width={4}
                    height={4}
                    fill={dotColor}
                  />
                )}
                {hasPhotoOverlay && (
                  <SvgText
                    x={region.labelPos.x}
                    y={region.labelPos.y + 3}
                    textAnchor="middle"
                    fontFamily={FONT_FAMILY}
                    fontSize={fontSize}
                    fill="none"
                    stroke={TRAVEL_COLORS.photoLabelStroke}
                    strokeWidth={2.2}
                    strokeLinejoin="round"
                  >
                    {region.shortName}
                  </SvgText>
                )}
                <SvgText
                  x={region.labelPos.x}
                  y={region.labelPos.y + 3}
                  textAnchor="middle"
                  fontFamily={FONT_FAMILY}
                  fontSize={fontSize}
                  fill={textColor}
                >
                  {region.shortName}
                </SvgText>
              </G>
            )
          })}
        </Svg>
      </View>

      {/* 작은 광역시도 쉽게 고를 수 있는 19개 지역 퀵 선택 바 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {KOREA_REGIONS.map((region) => {
          const summary = regionSummaryMap[region.code]
          const visited = Boolean(summary?.visited)
          const grass = getGrassLevel(summary?.visitCount ?? 0)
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
                  { backgroundColor: visited ? grass.fill : TRAVEL_COLORS.unvisitedStroke },
                  visited && grass.level <= 1 && { borderWidth: 1, borderColor: TRAVEL_COLORS.primaryBorder },
                  selected && { backgroundColor: colors.white, borderWidth: 0 },
                ]}
              />
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {region.shortName}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>

      {/* 뷰 모드별 범례 · 사용 안내 팝업 (DL-107) */}
      <Modal
        visible={helpOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setHelpOpen(false)}
      >
        <View style={styles.helpBackdrop}>
          <Pressable
            style={styles.helpBackdropTap}
            onPress={() => setHelpOpen(false)}
            accessibilityLabel="지도 도움말 닫기"
          />
          <View style={styles.helpDialog} accessibilityViewIsModal>
            <View style={styles.helpTitleWrap}>
              <View style={styles.helpBadge}>
                <Text style={styles.helpBadgeText}>{isPhotoMode ? '포토 뷰' : '잔디 뷰'}</Text>
              </View>
              <Text style={styles.helpTitle}>
                {isPhotoMode ? '포토 뷰 보는 법' : '잔디 뷰 색상 안내'}
              </Text>
            </View>

            <Text style={styles.helpSubtitle}>
              {isPhotoMode
                ? '다녀온 지역의 대표 사진으로 대한민국 지도를 채워요.'
                : '방문 기록이 쌓일수록 보라색이 5단계로 진해져요.'}
            </Text>

            <View style={styles.helpList}>
              {isPhotoMode
                ? PHOTO_HELP_ITEMS.map((item) => (
                    <View key={item.key} style={styles.helpItemRow}>
                      <View style={[styles.helpSwatch, item.swatchStyle]} />
                      <View style={styles.helpItemTextWrap}>
                        <Text style={styles.helpItemLabel}>{item.label}</Text>
                        <Text style={styles.helpItemDesc}>{item.desc}</Text>
                      </View>
                    </View>
                  ))
                : GRASS_LEVELS.map((step) => (
                    <View key={step.level} style={styles.helpItemRow}>
                      <View
                        style={[
                          styles.helpSwatch,
                          {
                            backgroundColor: step.fill,
                            borderColor:
                              step.level === 0 ? TRAVEL_COLORS.unvisitedStroke : 'rgba(91,73,163,0.22)',
                          },
                        ]}
                      />
                      <View style={styles.helpItemTextWrap}>
                        <Text style={styles.helpItemLabel}>
                          {step.level === 4 ? '10회 이상' : step.label}
                        </Text>
                        <Text style={styles.helpItemDesc}>
                          {GRASS_HELP_DESCRIPTIONS[step.level]}
                        </Text>
                      </View>
                    </View>
                  ))}
            </View>

            <View style={styles.helpTipBox}>
              <Text style={styles.helpTipText}>
                {isPhotoMode
                  ? 'TIP · 지역을 고른 뒤 아래 카드의 "대표 사진 변경"에서 지도에 보일 사진을 바꿀 수 있어요.'
                  : 'TIP · 지역을 한 번 누르면 요약 카드, 한 번 더 누르면 해당 지역 기록 목록이 열려요.'}
              </Text>
            </View>

            <Pressable
              onPress={() => setHelpOpen(false)}
              style={({ pressed }) => [styles.helpConfirmBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="확인"
            >
              <Text style={styles.helpConfirmText}>확인</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
    gap: 8,
    marginBottom: 10,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    fontSize: 13,
    color: colors.text,
  },
  helpBtn: {
    width: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpBtnText: {
    fontSize: 11,
    color: TRAVEL_COLORS.primaryDark,
    lineHeight: 13,
  },
  cardHint: {
    fontSize: 10,
    color: TRAVEL_COLORS.textMuted,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: TRAVEL_COLORS.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    padding: 2,
  },
  segmentBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  segmentBtnActive: {
    backgroundColor: TRAVEL_COLORS.primary,
  },
  segmentText: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
  },
  segmentTextActive: {
    color: colors.white,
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
    width: 7,
    height: 7,
    borderRadius: 2,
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
  helpBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 22, 38, 0.54)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  helpBackdropTap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  helpDialog: {
    width: '100%',
    maxWidth: 332,
    backgroundColor: TRAVEL_COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    padding: 18,
    gap: 12,
    elevation: 10,
  },
  helpTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  helpBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  helpBadgeText: {
    fontSize: 10,
    color: TRAVEL_COLORS.primaryDark,
  },
  helpTitle: {
    fontSize: 14,
    color: colors.text,
  },
  helpSubtitle: {
    fontSize: 11.5,
    lineHeight: 17,
    color: TRAVEL_COLORS.textMuted,
  },
  helpList: {
    gap: 8,
  },
  helpItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: TRAVEL_COLORS.bg,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
  },
  helpSwatch: {
    width: 22,
    height: 16,
    borderRadius: 4,
    borderWidth: 1,
  },
  helpItemTextWrap: {
    flex: 1,
    gap: 2,
  },
  helpItemLabel: {
    fontSize: 12,
    color: colors.text,
  },
  helpItemDesc: {
    fontSize: 10.5,
    lineHeight: 15,
    color: TRAVEL_COLORS.textMuted,
  },
  helpTipBox: {
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  helpTipText: {
    fontSize: 10.5,
    lineHeight: 16,
    color: TRAVEL_COLORS.primaryDark,
  },
  helpConfirmBtn: {
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: TRAVEL_COLORS.primary,
    alignItems: 'center',
  },
  helpConfirmText: {
    fontSize: 12.5,
    color: colors.white,
  },
})
