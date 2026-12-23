import { useState } from 'react'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { formatVisitRange, getGrassLevel } from '../../utils/koreaMap.js'
import { TRAVEL_COLORS } from './travelMock.js'

/**
 * 지도에서 선택한 시/도의 요약 카드 (DL-61).
 * - 방문 지역: 방문 횟수, 최근 방문일, 여행 일기 미리보기와 기록 보기/추가 버튼
 * - 미방문 지역: 빈 발자취 안내 문구와 첫 여행 기록 남기기 버튼
 */
export default function RegionPreviewCard({
  region,
  summary,
  onPressViewLogs,
  onPressChangeCover,
  onPressAddLog,
}) {
  const [thumbFailed, setThumbFailed] = useState({})

  if (!region) return null

  const visited = Boolean(summary?.visited)
  const visitCount = summary?.visitCount ?? 0
  const grass = getGrassLevel(visitCount)
  const latestLog = summary?.latestLog ?? null
  const latestLogPhotoUrl = latestLog?.photos?.[0]?.photoUrl ?? null
  const showThumb = Boolean(latestLogPhotoUrl) && !thumbFailed[latestLogPhotoUrl]
  const photoCount = latestLog?.photos?.length ?? 0

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.regionName}>{region.name}</Text>
          <View
            style={[
              styles.badge,
              visited
                ? { backgroundColor: grass.fill, borderWidth: 1, borderColor: TRAVEL_COLORS.primaryBorder }
                : styles.badgeUnvisited,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                visited ? { color: grass.textColor } : styles.badgeTextUnvisited,
              ]}
            >
              {visited ? `방문 ${visitCount}회` : '미방문'}
            </Text>
          </View>
        </View>
        {visited && latestLog?.visitDate && (
          <Text style={styles.dateText}>
            {formatVisitRange(latestLog.visitDate, latestLog.visitEndDate)}
          </Text>
        )}
      </View>

      {visited && latestLog ? (
        <>
          <Pressable
            onPress={() => onPressViewLogs?.(region)}
            style={({ pressed }) => [styles.previewBox, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${region.shortName} 최신 여행 기록 및 전체 목록 보기`}
          >
            <View style={styles.previewRow}>
              {showThumb ? (
                <Image
                  source={{ uri: latestLogPhotoUrl }}
                  style={styles.thumb}
                  resizeMode="cover"
                  onError={() => setThumbFailed((cur) => ({ ...cur, [latestLogPhotoUrl]: true }))}
                />
              ) : (
                <View style={[styles.thumb, styles.thumbFallback]}>
                  <Text style={styles.thumbFallbackText}>사진</Text>
                </View>
              )}
              <View style={styles.previewTextWrap}>
                <Text style={styles.previewContent} numberOfLines={2}>
                  {latestLog.content || '사진으로 남긴 여행 기록이에요'}
                </Text>
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>작성자 {latestLog.creatorNickname ?? '우리'}</Text>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.metaText}>사진 {photoCount}장</Text>
                </View>
              </View>
              <Text style={styles.previewChevron}>›</Text>
            </View>
          </Pressable>

          <View style={styles.buttonRow}>
            <Pressable
              onPress={() => onPressViewLogs?.(region)}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`${region.shortName} 여행 기록 보기`}
            >
              <Text style={styles.secondaryBtnText}>기록 {visitCount}개</Text>
            </Pressable>
            {onPressChangeCover && (
              <Pressable
                onPress={() => onPressChangeCover(region)}
                style={({ pressed }) => [styles.coverBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`${region.shortName} 대표 사진 변경`}
              >
                <Text style={styles.coverBtnText}>대표 사진</Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => onPressAddLog?.(region)}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`${region.shortName} 새 기록 남기기`}
            >
              <Text style={styles.primaryBtnText}>+ 기록</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>아직 다녀오지 않은 지역이에요</Text>
          <Text style={styles.emptySub}>
            {region.shortName}에서의 첫 여행 사진과 일기를 남겨보세요!
          </Text>
          <Pressable
            onPress={() => onPressAddLog?.(region)}
            style={({ pressed }) => [styles.emptyBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${region.shortName} 첫 여행 기록 남기기`}
          >
            <Text style={styles.primaryBtnText}>+ 첫 여행 기록 남기기</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    marginTop: 12,
    backgroundColor: TRAVEL_COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    padding: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  regionName: {
    fontSize: 15,
    color: colors.text,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeVisited: {
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  badgeUnvisited: {
    backgroundColor: '#F3F2EE',
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
  },
  badgeText: {
    fontSize: 11,
  },
  badgeTextVisited: {
    color: TRAVEL_COLORS.primaryDark,
  },
  badgeTextUnvisited: {
    color: TRAVEL_COLORS.textMuted,
  },
  dateText: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
  },
  previewBox: {
    backgroundColor: TRAVEL_COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    padding: 10,
    marginBottom: 10,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumb: {
    width: 54,
    height: 54,
    borderRadius: 10,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
  },
  thumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbFallbackText: {
    fontSize: 10,
    color: TRAVEL_COLORS.primaryDark,
  },
  previewTextWrap: {
    flex: 1,
  },
  previewChevron: {
    fontSize: 16,
    color: TRAVEL_COLORS.textMuted,
    paddingLeft: 2,
  },
  previewContent: {
    fontSize: 12,
    lineHeight: 19,
    color: colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  metaText: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
  },
  metaDot: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
    backgroundColor: TRAVEL_COLORS.primarySoft,
  },
  secondaryBtnText: {
    fontSize: 12,
    color: TRAVEL_COLORS.primaryDark,
  },
  coverBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    backgroundColor: TRAVEL_COLORS.bg,
  },
  coverBtnText: {
    fontSize: 12,
    color: colors.text,
  },
  primaryBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: TRAVEL_COLORS.primary,
  },
  primaryBtnText: {
    fontSize: 12,
    color: colors.white,
  },
  emptyBox: {
    alignItems: 'center',
    backgroundColor: TRAVEL_COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.border,
    paddingVertical: 18,
    paddingHorizontal: 14,
  },
  emptyTitle: {
    fontSize: 13,
    color: colors.text,
    marginBottom: 5,
  },
  emptySub: {
    fontSize: 11,
    color: TRAVEL_COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 12,
  },
  emptyBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: TRAVEL_COLORS.primary,
  },
  pressed: {
    opacity: 0.8,
  },
})
