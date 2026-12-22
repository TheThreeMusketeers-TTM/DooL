import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import LineIcon from '../../components/icons/LineIcon.js'
import { colors } from '../../theme/colors.js'
import { canEditCalendarEvent, formatEventRange, formatSelectedDate } from '../../utils/calendar.js'
import { CALENDAR_COLORS, getCategoryMeta } from './calendarMock.js'

function EventCard({ event, onPress }) {
  const category = getCategoryMeta(event.category, event.colorCode, event.creatorId)
  const rangeLabel = formatEventRange(event.eventDate, event.endDate)
  const isAuto = Boolean(event.isAutoAnniversary || event.readOnly)
  const editable = canEditCalendarEvent(event)

  const content = (
    <>
      <View style={[styles.colorBar, { backgroundColor: category.color }]} />
      <View style={styles.eventBody}>
        <View style={styles.metaRow}>
          <View style={styles.metaLeft}>
            <View style={[styles.categoryChip, { backgroundColor: category.softBg }]}>
              <View style={[styles.categoryDot, { backgroundColor: category.color }]} />
              <Text style={[styles.categoryLabel, { color: category.textColor }]}>
                {isAuto ? '♥ 기념일' : category.label}
              </Text>
            </View>
            {isAuto ? (
              <View style={styles.autoBadge}>
                <Text style={styles.autoBadgeText}>자동 기념일</Text>
              </View>
            ) : null}
            {rangeLabel ? <Text style={styles.rangeText}>{rangeLabel}</Text> : null}
          </View>
          <View style={styles.metaRight}>
            {!isAuto && event.creatorName ? <Text style={styles.creatorText}>{event.creatorName}</Text> : null}
            {onPress ? <Text style={styles.editHint}>›</Text> : null}
          </View>
        </View>
        <Text style={styles.eventTitle} numberOfLines={1}>
          {event.title}
        </Text>
        {event.memo ? (
          <Text style={styles.eventMemo} numberOfLines={2}>
            {event.memo}
          </Text>
        ) : null}
      </View>
    </>
  )

  if (!onPress) {
    return <View style={[styles.eventCard, isAuto && styles.autoEventCard]}>{content}</View>
  }

  return (
    <Pressable
      onPress={() => onPress(event)}
      style={({ pressed }) => [styles.eventCard, isAuto && styles.autoEventCard, pressed && styles.eventCardPressed]}
      accessibilityRole="button"
      accessibilityLabel={editable ? `${event.title}, 수정 또는 삭제` : `${event.title}, 상세 보기`}
    >
      {content}
    </Pressable>
  )
}

function EmptyState({ onPressAdd }) {
  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIconWrap}>
        <LineIcon name="calendar" size={24} color={CALENDAR_COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>등록된 일정이 없어요</Text>
      <Text style={styles.emptyDesc}>두 사람만의 약속이나 기념일을 기록해 보세요</Text>
      <Pressable
        onPress={onPressAdd}
        style={({ pressed }) => [styles.emptyAddBtn, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="일정 추가하기"
      >
        <Text style={styles.emptyAddText}>+ 일정 추가하기</Text>
      </Pressable>
    </View>
  )
}

/**
 * 선택된 날짜의 일정 목록 패널.
 * 일정이 없으면 빈 상태 안내 문구와 일정 추가 유도 버튼을 보여준다.
 */
export default function DayEventList({ selectedDate, isToday, events, onPressAdd, onPressEvent }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.dateTitleRow}>
          <Text style={styles.dateTitle}>{formatSelectedDate(selectedDate)}</Text>
          {isToday && (
            <View style={styles.todayTag}>
              <Text style={styles.todayTagText}>오늘</Text>
            </View>
          )}
          <Text style={styles.countText}>{events.length > 0 ? `${events.length}개` : ''}</Text>
        </View>

        {events.length > 0 && (
          <Pressable
            onPress={onPressAdd}
            hitSlop={6}
            style={({ pressed }) => [styles.smallAddBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="이 날짜에 일정 추가"
          >
            <Text style={styles.smallAddText}>+ 일정</Text>
          </Pressable>
        )}
      </View>

      {events.length === 0 ? (
        <EmptyState onPressAdd={onPressAdd} />
      ) : (
        <View style={styles.list}>
          {events.map((event) => (
            <EventCard key={event.id} event={event} onPress={onPressEvent} />
          ))}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    marginTop: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  dateTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateTitle: {
    fontSize: 15,
    color: colors.text,
  },
  todayTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: CALENDAR_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.primaryBorder,
  },
  todayTagText: {
    fontSize: 10,
    color: CALENDAR_COLORS.primary,
  },
  countText: {
    fontSize: 12,
    color: colors.muted,
  },
  smallAddBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: CALENDAR_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.primaryBorder,
  },
  smallAddText: {
    fontSize: 11,
    color: CALENDAR_COLORS.primary,
  },

  list: {
    gap: 10,
  },
  eventCard: {
    flexDirection: 'row',
    backgroundColor: CALENDAR_COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.border,
    padding: 12,
    gap: 12,
  },
  autoEventCard: {
    backgroundColor: '#FFF9FB',
    borderColor: '#F3CFD9',
  },
  eventCardPressed: {
    backgroundColor: CALENDAR_COLORS.bg,
  },
  colorBar: {
    width: 4,
    borderRadius: 2,
  },
  eventBody: {
    flex: 1,
    gap: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  rangeText: {
    fontSize: 10,
    color: CALENDAR_COLORS.primary,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  categoryDot: {
    width: 6,
    height: 6,
    borderRadius: 1.5,
  },
  categoryLabel: {
    fontSize: 10,
  },
  autoBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#F2C6D5',
    backgroundColor: colors.white,
  },
  autoBadgeText: {
    fontSize: 10,
    color: '#A83F62',
  },
  creatorText: {
    fontSize: 11,
    color: colors.muted,
  },
  metaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editHint: {
    fontSize: 15,
    lineHeight: 16,
    color: colors.faint,
  },
  eventTitle: {
    fontSize: 14,
    color: colors.text,
  },
  eventMemo: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 17,
  },

  emptyCard: {
    alignItems: 'center',
    backgroundColor: CALENDAR_COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.border,
    paddingVertical: 28,
    paddingHorizontal: 20,
  },
  emptyIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: CALENDAR_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: CALENDAR_COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 14,
    color: colors.text,
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: 16,
  },
  emptyAddBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: CALENDAR_COLORS.primary,
  },
  emptyAddText: {
    fontSize: 13,
    color: colors.white,
  },
  pressed: {
    opacity: 0.78,
  },
})
