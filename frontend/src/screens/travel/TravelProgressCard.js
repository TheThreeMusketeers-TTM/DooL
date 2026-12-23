import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { TRAVEL_COLORS } from './travelMock.js'

/**
 * 전국 발자취 달성률(%) 카드 및 프로그레스 바 (DL-63).
 * - 방문 지역 수, 전체 지역 수(19), 달성률(%), 여행 등급 라벨을 한눈에 보여준다.
 * - 카드를 누르거나 우측 버튼을 누르면 지역 스탬프 도감 팝업이 열린다.
 */
export default function TravelProgressCard({
  visitedCount = 0,
  totalCount = 19,
  progressPercent = 0,
  progressLabel = '첫 발자취 대기 중',
  onPressOpenStamps,
}) {
  const safePercent = Math.min(100, Math.max(0, Number(progressPercent) || 0))

  return (
    <Pressable
      onPress={onPressOpenStamps}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`전국 발자취 달성률 ${safePercent}%, 지역 스탬프 도감 열기`}
    >
      <View style={styles.topRow}>
        <View style={styles.leftCol}>
          <View style={styles.titleLine}>
            <Text style={styles.title}>전국 발자취</Text>
            <View style={styles.rankBadge}>
              <Text style={styles.rankText}>{progressLabel}</Text>
            </View>
          </View>
          <View style={styles.statLine}>
            <Text style={styles.percentText}>{safePercent}%</Text>
            <Text style={styles.countText}>
              {visitedCount} / {totalCount} 지역 스탬프
            </Text>
          </View>
        </View>

        <View style={styles.ctaPill}>
          <Text style={styles.ctaText}>스탬프 도감 ›</Text>
        </View>
      </View>

      <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: safePercent }}>
        <View style={[styles.fill, { width: `${safePercent}%` }]}>
          {safePercent >= 8 && <View style={styles.fillShine} />}
        </View>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    backgroundColor: TRAVEL_COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    padding: 14,
  },
  pressed: {
    opacity: 0.88,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  leftCol: {
    flex: 1,
    gap: 5,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  title: {
    fontSize: 13,
    color: colors.text,
  },
  rankBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  rankText: {
    fontSize: 10,
    color: TRAVEL_COLORS.primaryDark,
  },
  statLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
  },
  percentText: {
    fontSize: 18,
    color: TRAVEL_COLORS.primaryDark,
  },
  countText: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
  },
  ctaPill: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: TRAVEL_COLORS.primary,
  },
  ctaText: {
    fontSize: 11,
    color: colors.white,
  },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EFECE6',
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: TRAVEL_COLORS.primary,
    justifyContent: 'flex-start',
  },
  fillShine: {
    height: 3,
    marginTop: 1,
    marginHorizontal: 2,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
})
