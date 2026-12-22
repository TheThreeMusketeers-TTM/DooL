import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { WEEKDAY_LABELS, buildMonthGrid, buildWeekBars, formatYearMonth } from '../../utils/calendar.js'
import { CALENDAR_COLORS, CALENDAR_LEGEND_ITEMS, getCategoryMeta } from './calendarMock.js'

// 한 주에서 날짜 아래에 동시에 표시할 최대 색상 띠 줄 수 (초과분은 '+N'으로 말줄임)
const MAX_VISIBLE_LANES = 3
const BAR_HEIGHT = 5
const LANE_STEP = 7
const BARS_AREA_HEIGHT = (MAX_VISIBLE_LANES - 1) * LANE_STEP + BAR_HEIGHT + 2

/**
 * 월간 달력 카드.
 * - 상단 `< YYYY년 MM월 >` 헤더로 이전/다음 달 이동
 * - 오늘 날짜 강조 및 선택된 날짜 포커스 표시
 * - 단일 일정과 연속 일정(주/월 경계 포함)을 카테고리 색상 띠로 표시하고, 최대 3줄 초과 시 '+N'으로 말줄임
 */
export default function CalendarGrid({
  year,
  month,
  today,
  selectedDate,
  events,
  isCurrentMonth,
  onPrevMonth,
  onNextMonth,
  onJumpToday,
  onSelectDate,
}) {
  const cells = buildMonthGrid(year, month)
  const weeks = []
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7))
  }

  // 날짜별 자동 계산 기념일 맵 (달력 셀 상단에 하트 배지를 표시하기 위해 사용)
  const autoAnnivByDate = {}
  for (const event of events) {
    if (event.isAutoAnniversary && !autoAnnivByDate[event.eventDate]) {
      autoAnnivByDate[event.eventDate] = event
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable
          onPress={onPrevMonth}
          hitSlop={8}
          style={({ pressed }) => [styles.navBtn, pressed && styles.navBtnPressed]}
          accessibilityRole="button"
          accessibilityLabel="이전 달"
        >
          <Text style={styles.navArrow}>‹</Text>
        </Pressable>

        <View style={styles.monthCenter}>
          <Text style={styles.monthTitle}>{formatYearMonth(year, month)}</Text>
          {!isCurrentMonth && (
            <Pressable
              onPress={onJumpToday}
              hitSlop={6}
              style={({ pressed }) => [styles.todayChip, pressed && styles.navBtnPressed]}
              accessibilityRole="button"
              accessibilityLabel="오늘 달로 이동"
            >
              <Text style={styles.todayChipText}>오늘</Text>
            </Pressable>
          )}
        </View>

        <Pressable
          onPress={onNextMonth}
          hitSlop={8}
          style={({ pressed }) => [styles.navBtn, pressed && styles.navBtnPressed]}
          accessibilityRole="button"
          accessibilityLabel="다음 달"
        >
          <Text style={styles.navArrow}>›</Text>
        </Pressable>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAY_LABELS.map((label, idx) => (
          <View key={label} style={styles.weekdayCell}>
            <Text
              style={[
                styles.weekdayText,
                idx === 0 && styles.sundayText,
                idx === 6 && styles.saturdayText,
              ]}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {weeks.map((week, rowIdx) => {
          const { bars, overflowByCol, countByCol } = buildWeekBars(week, events, MAX_VISIBLE_LANES)

          return (
            <View key={week[0].date} style={[styles.weekRow, rowIdx > 0 && styles.weekDivider]}>
              <View style={styles.dayColumns}>
                {week.map((cell, colIdx) => {
                  const isToday = cell.date === today
                  const isSelected = cell.date === selectedDate
                  const eventCount = countByCol[colIdx]
                  const overflowCount = overflowByCol[colIdx]
                  const autoAnniv = autoAnnivByDate[cell.date]

                  const dayTextStyle = [
                    styles.dayText,
                    cell.weekday === 0 && styles.sundayText,
                    cell.weekday === 6 && styles.saturdayText,
                    !cell.inCurrentMonth && styles.outsideText,
                    isToday && !isSelected && styles.todayText,
                    isSelected && styles.selectedText,
                  ]

                  return (
                    <Pressable
                      key={cell.date}
                      onPress={() => onSelectDate(cell)}
                      style={({ pressed }) => [styles.dayCell, pressed && styles.dayCellPressed]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${cell.date}${isToday ? ', 오늘' : ''}${autoAnniv ? `, ${autoAnniv.anniversaryLabel}` : ''}${eventCount > 0 ? `, 일정 ${eventCount}개` : ''}`}
                    >
                      <View
                        style={[
                          styles.dayBadge,
                          isToday && !isSelected && styles.todayBadge,
                          autoAnniv && !isSelected && !isToday && styles.annivBadge,
                          isSelected && styles.selectedBadge,
                        ]}
                      >
                        <Text style={dayTextStyle}>{cell.day}</Text>
                        {autoAnniv && (
                          <Text
                            style={[
                              styles.annivHeart,
                              !cell.inCurrentMonth && styles.annivHeartMuted,
                              isSelected && styles.annivHeartSelected,
                            ]}
                          >
                            ♥
                          </Text>
                        )}
                        {isToday && isSelected && <View style={styles.todaySelectedDot} />}
                      </View>

                      <View style={styles.barSpacer} />

                      <View style={styles.overflowRow}>
                        {overflowCount > 0 && <Text style={styles.moreText}>+{overflowCount}</Text>}
                      </View>
                    </Pressable>
                  )
                })}
              </View>

              <View pointerEvents="none" style={styles.barsOverlay}>
                {bars.map((bar) => {
                  const meta = getCategoryMeta(bar.event.category, bar.event.colorCode, bar.event.creatorId)
                  const allOutside = week
                    .slice(bar.startCol, bar.endCol + 1)
                    .every((cell) => !cell.inCurrentMonth)

                  return (
                    <View
                      key={`${bar.event.id}-${bar.startCol}`}
                      style={[
                        styles.barSlot,
                        {
                          top: bar.lane * LANE_STEP,
                          left: `${(bar.startCol / 7) * 100}%`,
                          width: `${(bar.span / 7) * 100}%`,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.barFill,
                          {
                            backgroundColor: meta.color,
                            opacity: allOutside ? 0.45 : 1,
                            marginLeft: bar.continuesLeft ? 0 : 4,
                            marginRight: bar.continuesRight ? 0 : 4,
                            borderTopLeftRadius: bar.continuesLeft ? 0 : 2.5,
                            borderBottomLeftRadius: bar.continuesLeft ? 0 : 2.5,
                            borderTopRightRadius: bar.continuesRight ? 0 : 2.5,
                            borderBottomRightRadius: bar.continuesRight ? 0 : 2.5,
                          },
                        ]}
                      />
                    </View>
                  )
                })}
              </View>
            </View>
          )
        })}
      </View>

      <View style={styles.legend}>
        {CALENDAR_LEGEND_ITEMS.map((item) => (
          <View key={item.key} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text style={styles.legendLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: CALENDAR_COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.border,
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginBottom: 14,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.border,
    backgroundColor: CALENDAR_COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnPressed: {
    opacity: 0.7,
  },
  navArrow: {
    fontSize: 20,
    lineHeight: 22,
    color: colors.text,
  },
  monthCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthTitle: {
    fontSize: 16,
    color: colors.text,
  },
  todayChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: CALENDAR_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.primaryBorder,
  },
  todayChipText: {
    fontSize: 10,
    color: CALENDAR_COLORS.primary,
  },

  weekdayRow: {
    flexDirection: 'row',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: CALENDAR_COLORS.border,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
  },
  weekdayText: {
    fontSize: 11,
    color: colors.muted,
  },
  sundayText: {
    color: CALENDAR_COLORS.sunday,
  },
  saturdayText: {
    color: CALENDAR_COLORS.saturday,
  },

  grid: {
    marginTop: 4,
  },
  weekRow: {
    position: 'relative',
  },
  weekDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#F0EEE8',
  },
  dayColumns: {
    flexDirection: 'row',
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 5,
    paddingBottom: 4,
    borderRadius: 10,
  },
  dayCellPressed: {
    backgroundColor: CALENDAR_COLORS.bg,
  },
  dayBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  todayBadge: {
    backgroundColor: CALENDAR_COLORS.todayBg,
    borderWidth: 1.5,
    borderColor: CALENDAR_COLORS.primary,
  },
  annivBadge: {
    backgroundColor: '#FFF0F5',
    borderWidth: 1,
    borderColor: '#F3C2D3',
  },
  selectedBadge: {
    backgroundColor: CALENDAR_COLORS.primary,
  },
  annivHeart: {
    position: 'absolute',
    top: -3,
    right: -3,
    fontSize: 9,
    lineHeight: 10,
    color: colors.heart,
  },
  annivHeartMuted: {
    opacity: 0.45,
  },
  annivHeartSelected: {
    color: '#FFD3E1',
  },
  todaySelectedDot: {
    position: 'absolute',
    bottom: 2,
    width: 4,
    height: 4,
    borderRadius: 1,
    backgroundColor: colors.white,
  },
  dayText: {
    fontSize: 12,
    color: colors.text,
  },
  outsideText: {
    color: CALENDAR_COLORS.outsideText,
  },
  todayText: {
    color: CALENDAR_COLORS.primary,
  },
  selectedText: {
    color: colors.white,
  },

  barSpacer: {
    height: BARS_AREA_HEIGHT,
  },
  barsOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 35,
    height: BARS_AREA_HEIGHT,
  },
  barSlot: {
    position: 'absolute',
    height: BAR_HEIGHT,
  },
  barFill: {
    height: BAR_HEIGHT,
  },
  overflowRow: {
    height: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    fontSize: 9,
    lineHeight: 11,
    color: CALENDAR_COLORS.primary,
  },

  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: CALENDAR_COLORS.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 10,
    height: 5,
    borderRadius: 2,
  },
  legendLabel: {
    fontSize: 10,
    color: colors.muted,
  },
})
