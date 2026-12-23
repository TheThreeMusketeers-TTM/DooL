import { useEffect, useMemo, useState } from 'react'
import { Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from './AppText.js'
import { colors } from '../theme/colors.js'
import {
  WEEKDAY_LABELS,
  buildMonthGrid,
  formatYearMonth,
  parseDateString,
  shiftMonth,
} from '../utils/calendar.js'
import { todayKST } from '../utils/dday.js'

const PICKER_COLORS = {
  bg: '#F8F7F4',
  card: '#FFFFFF',
  border: '#E5E3DD',
  primary: '#7C69C4',
  primaryDark: '#5B49A3',
  primarySoft: '#F1EEF9',
  primaryBorder: '#CFC6EE',
  rangeEndpoint: '#E1D9F7',
  sunday: '#D96B78',
  saturday: '#6B7FD7',
  outsideText: '#C9C5BC',
  textMuted: '#8B8780',
}

/**
 * DooL 공용 커스텀 도트 달력 선택 팝업 (DL-64).
 * - 여행 지도(방문 날짜·연박)와 공유 캘린더(일정 등록·수정)에서 공통으로 사용한다.
 * - 월 이동(‹/›), 연도 이동(«/»), 오늘 점프, 기간 하이라이트(rangeStart~rangeEnd)를 지원한다.
 */
export default function DatePickerModal({
  visible,
  title = '날짜 선택',
  selectedDate,
  minDate = null,
  rangeStart = null,
  rangeEnd = null,
  onSelectDate,
  onCancel,
}) {
  const insets = useSafeAreaInsets()
  const today = todayKST()
  const baseParts = parseDateString(selectedDate || today)

  const [viewYear, setViewYear] = useState(baseParts.year)
  const [viewMonth, setViewMonth] = useState(baseParts.month)

  useEffect(() => {
    if (!visible) return
    const next = parseDateString(selectedDate || today)
    setViewYear(next.year)
    setViewMonth(next.month)
  }, [visible, selectedDate, today])

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth])
  const weeks = useMemo(() => {
    const rows = []
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7))
    }
    return rows
  }, [cells])

  if (!visible) return null

  const moveMonth = (delta) => {
    const next = shiftMonth(viewYear, viewMonth, delta)
    setViewYear(next.year)
    setViewMonth(next.month)
  }

  const jumpToday = () => {
    const t = parseDateString(today)
    setViewYear(t.year)
    setViewMonth(t.month)
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="달력 닫기" />

        <View style={[styles.dialog, { marginTop: insets.top + 16, marginBottom: Math.max(insets.bottom, 16) }]}>
          {/* 헤더 */}
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <View style={styles.headerRight}>
              <Pressable
                onPress={jumpToday}
                hitSlop={6}
                style={({ pressed }) => [styles.todayBtn, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={styles.todayBtnText}>오늘</Text>
              </Pressable>
              <Pressable
                onPress={onCancel}
                hitSlop={8}
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="닫기"
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </Pressable>
            </View>
          </View>

          {/* 연도·월 이동 바 */}
          <View style={styles.navBar}>
            <View style={styles.navGroup}>
              <Pressable
                onPress={() => moveMonth(-12)}
                hitSlop={6}
                style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="이전 연도"
              >
                <Text style={styles.navText}>«</Text>
              </Pressable>
              <Pressable
                onPress={() => moveMonth(-1)}
                hitSlop={6}
                style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="이전 달"
              >
                <Text style={styles.navText}>‹</Text>
              </Pressable>
            </View>

            <Text style={styles.monthLabel}>{formatYearMonth(viewYear, viewMonth)}</Text>

            <View style={styles.navGroup}>
              <Pressable
                onPress={() => moveMonth(1)}
                hitSlop={6}
                style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="다음 달"
              >
                <Text style={styles.navText}>›</Text>
              </Pressable>
              <Pressable
                onPress={() => moveMonth(12)}
                hitSlop={6}
                style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="다음 연도"
              >
                <Text style={styles.navText}>»</Text>
              </Pressable>
            </View>
          </View>

          {/* 요일 헤더 */}
          <View style={styles.weekdayRow}>
            {WEEKDAY_LABELS.map((day, idx) => (
              <View key={day} style={styles.weekdayCell}>
                <Text
                  style={[
                    styles.weekdayText,
                    idx === 0 && styles.sundayText,
                    idx === 6 && styles.saturdayText,
                  ]}
                >
                  {day}
                </Text>
              </View>
            ))}
          </View>

          {/* 날짜 그리드 */}
          <View style={styles.grid}>
            {weeks.map((week, rowIdx) => (
              <View key={`wk-${rowIdx}`} style={styles.weekRow}>
                {week.map((cell) => {
                  const disabled = Boolean(minDate && cell.date < minDate)
                  const isSelected = cell.date === selectedDate
                  const isToday = cell.date === today
                  const isRangeEndpoint =
                    Boolean(rangeStart && rangeEnd && rangeEnd > rangeStart) &&
                    (cell.date === rangeStart || cell.date === rangeEnd)
                  const inRange =
                    Boolean(rangeStart && rangeEnd && rangeEnd > rangeStart) &&
                    cell.date > rangeStart &&
                    cell.date < rangeEnd

                  return (
                    <Pressable
                      key={cell.date}
                      disabled={disabled}
                      onPress={() => onSelectDate?.(cell.date)}
                      style={({ pressed }) => [
                        styles.dayCell,
                        inRange && styles.dayCellInRange,
                        isRangeEndpoint && !isSelected && styles.dayCellEndpoint,
                        isSelected && styles.dayCellSelected,
                        disabled && styles.dayCellDisabled,
                        pressed && !disabled && styles.pressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected, disabled }}
                      accessibilityLabel={`${cell.date} 선택`}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          !cell.inCurrentMonth && styles.outsideDayText,
                          cell.inCurrentMonth && cell.weekday === 0 && styles.sundayText,
                          cell.inCurrentMonth && cell.weekday === 6 && styles.saturdayText,
                          (inRange || isRangeEndpoint) && styles.rangeDayText,
                          isSelected && styles.selectedDayText,
                        ]}
                      >
                        {cell.day}
                      </Text>
                      {isToday && (
                        <View
                          style={[
                            styles.todayDot,
                            isSelected && styles.todayDotSelected,
                          ]}
                        />
                      )}
                    </Pressable>
                  )
                })}
              </View>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 22, 38, 0.52)',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  dialog: {
    backgroundColor: PICKER_COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PICKER_COLORS.border,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 15,
    color: colors.text,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: PICKER_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: PICKER_COLORS.primaryBorder,
  },
  todayBtnText: {
    fontSize: 11,
    color: PICKER_COLORS.primaryDark,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: PICKER_COLORS.bg,
    borderWidth: 1,
    borderColor: PICKER_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 12,
    color: PICKER_COLORS.textMuted,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: PICKER_COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PICKER_COLORS.border,
    paddingVertical: 7,
    paddingHorizontal: 8,
    marginBottom: 10,
  },
  navGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  navBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: PICKER_COLORS.card,
    borderWidth: 1,
    borderColor: PICKER_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: {
    fontSize: 13,
    color: PICKER_COLORS.primaryDark,
  },
  monthLabel: {
    fontSize: 13,
    color: colors.text,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  weekdayText: {
    fontSize: 11,
    color: PICKER_COLORS.textMuted,
  },
  sundayText: {
    color: PICKER_COLORS.sunday,
  },
  saturdayText: {
    color: PICKER_COLORS.saturday,
  },
  grid: {
    gap: 4,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 2,
  },
  dayCell: {
    flex: 1,
    height: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellInRange: {
    backgroundColor: PICKER_COLORS.primarySoft,
  },
  dayCellEndpoint: {
    backgroundColor: PICKER_COLORS.rangeEndpoint,
    borderWidth: 1,
    borderColor: PICKER_COLORS.primaryBorder,
  },
  dayCellSelected: {
    backgroundColor: PICKER_COLORS.primary,
  },
  dayCellDisabled: {
    opacity: 0.3,
  },
  dayText: {
    fontSize: 12,
    color: colors.text,
  },
  outsideDayText: {
    color: PICKER_COLORS.outsideText,
  },
  rangeDayText: {
    color: PICKER_COLORS.primaryDark,
  },
  selectedDayText: {
    color: colors.white,
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 1,
    backgroundColor: PICKER_COLORS.primary,
    marginTop: 2,
  },
  todayDotSelected: {
    backgroundColor: colors.white,
  },
  pressed: {
    opacity: 0.78,
  },
})
