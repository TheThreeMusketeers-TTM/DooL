import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  calendarErrorMessage,
  createCalendarEvent as createCalendarEventApi,
  deleteCalendarEvent as deleteCalendarEventApi,
  fetchMonthlyEvents,
  resetCalendarUserCache,
  updateCalendarEvent as updateCalendarEventApi,
} from '../../api/calendar.js'
import { hasServer } from '../../api/client.js'
import { Text } from '../../components/AppText.js'
import TabBar from '../../components/TabBar.js'
import { colors } from '../../theme/colors.js'
import {
  buildAutoAnniversaryEvents,
  buildMonthGrid,
  canEditCalendarEvent,
  getEventsForDate,
  parseDateString,
  shiftMonth,
  toDateString,
} from '../../utils/calendar.js'
import { todayKST } from '../../utils/dday.js'
import { HOME_MOCK } from '../home/homeMock.js'
import TopBar from '../home/TopBar.js'
import CalendarGrid from './CalendarGrid.js'
import DayEventList from './DayEventList.js'
import EventFormSheet from './EventFormSheet.js'
import {
  CALENDAR_CATEGORIES,
  CALENDAR_COLORS,
  createCalendarEvent,
  createInitialCalendarEvents,
  deleteCalendarEvent,
  updateCalendarEvent,
} from './calendarMock.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const DEFAULT_COINS = 1240

/**
 * 공유 캘린더 메인 화면 (DL-55).
 * 상단 공통 바(TopBar) 아래에 월간 달력 조회와 선택된 날짜의 일정 목록을 보여준다.
 * visible이 전달되면 Modal로 열려 홈 화면 탭에서 바로 전환할 수 있고, 추후 내비게이션 연결 시에는 단독 화면으로도 쓸 수 있다.
 */
export default function CalendarScreen({
  visible,
  onClose,
  startedOn = HOME_MOCK.startedOn,
  initialEvents,
  coins = DEFAULT_COINS,
  hasUnread = false,
  showTopBar = true,
  showTabBar = true,
  onPressCoin,
  onPressBuyCoin,
 
  onPressTab,
  onPressAddEvent,
}) {
  const insets = useSafeAreaInsets()
  const today = todayKST()
  const todayParts = parseDateString(today)

  const [viewYear, setViewYear] = useState(todayParts.year)
  const [viewMonth, setViewMonth] = useState(todayParts.month)
  const [selectedDate, setSelectedDate] = useState(today)
  const [events, setEvents] = useState(() =>
    initialEvents ?? (hasServer ? [] : createInitialCalendarEvents(today)),
  )
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  // 월을 빠르게 넘길 때 이전 달의 늦은 응답이 현재 달 일정을 덮어쓰지 않도록 요청 순번을 관리한다
  const latestReqRef = useRef(0)

  const loadMonthEvents = useCallback(async (year, month) => {
    if (!hasServer || initialEvents) return
    const reqId = ++latestReqRef.current
    setLoading(true)
    setLoadError(null)
    try {
      const list = await fetchMonthlyEvents(year, month)
      if (reqId !== latestReqRef.current) return
      if (list) setEvents(list)
    } catch (e) {
      if (reqId !== latestReqRef.current) return
      setLoadError(calendarErrorMessage(e, '일정을 불러오지 못했어요.'))
    } finally {
      if (reqId === latestReqRef.current) setLoading(false)
    }
  }, [initialEvents])

  useEffect(() => {
    if (visible === false) {
      resetCalendarUserCache()
      return
    }
    loadMonthEvents(viewYear, viewMonth)
  }, [visible, viewYear, viewMonth, loadMonthEvents])

  // 현재 달력 그리드에 표시되는 날짜 범위의 100일·주년 자동 기념일을 실시간 계산한다 (DB·상태에 별도 저장 X)
  const autoAnniversaries = useMemo(() => {
    const cells = buildMonthGrid(viewYear, viewMonth)
    if (!cells.length) return []
    return buildAutoAnniversaryEvents(
      startedOn,
      cells[0].date,
      cells[cells.length - 1].date,
      CALENDAR_CATEGORIES.ANNIVERSARY.color,
    )
  }, [startedOn, viewYear, viewMonth])

  const displayEvents = useMemo(() => [...autoAnniversaries, ...events], [autoAnniversaries, events])
  const selectedEvents = useMemo(() => getEventsForDate(displayEvents, selectedDate), [displayEvents, selectedDate])
  const isCurrentMonth = viewYear === todayParts.year && viewMonth === todayParts.month

  const moveMonth = (delta) => {
    const next = shiftMonth(viewYear, viewMonth, delta)
    setViewYear(next.year)
    setViewMonth(next.month)
    if (next.year === todayParts.year && next.month === todayParts.month) {
      setSelectedDate(today)
    } else {
      setSelectedDate(toDateString(next.year, next.month, 1))
    }
  }

  const handleJumpToday = () => {
    setViewYear(todayParts.year)
    setViewMonth(todayParts.month)
    setSelectedDate(today)
  }

  const handleSelectDate = (cell) => {
    if (cell.date === selectedDate && cell.inCurrentMonth) {
      handleAddEvent()
      return
    }
    setSelectedDate(cell.date)
    if (!cell.inCurrentMonth) {
      const target = parseDateString(cell.date)
      setViewYear(target.year)
      setViewMonth(target.month)
    }
  }

  const handleAddEvent = () => {
    if (onPressAddEvent) {
      onPressAddEvent(selectedDate)
      return
    }
    setEditingEvent(null)
    setFormOpen(true)
  }

  const handleSelectEvent = (event) => {
    // 읽기 전용 일정(자동 기념일, 상대방 개인 일정)도 상세 내용은 볼 수 있도록 시트를 연다.
    setEditingEvent(event)
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingEvent(null)
  }

  const handleSubmitEvent = async (draft) => {
    if (editingEvent) {
      if (!canEditCalendarEvent(editingEvent)) return
      let updated
      try {
        updated = hasServer && !initialEvents
          ? await updateCalendarEventApi(editingEvent.id, draft)
          : await updateCalendarEvent(editingEvent, draft)
      } catch (e) {
        const err = new Error(calendarErrorMessage(e, '일정을 수정하지 못했어요.'))
        err.userMessage = err.message
        throw err
      }
      const target = parseDateString(updated.eventDate)
      setEvents((cur) => cur.map((item) => (item.id === updated.id ? updated : item)))
      setViewYear(target.year)
      setViewMonth(target.month)
      setSelectedDate(updated.eventDate)
      closeForm()
      return
    }

    let created
    try {
      created = hasServer && !initialEvents
        ? await createCalendarEventApi(draft)
        : await createCalendarEvent(draft)
    } catch (e) {
      const err = new Error(calendarErrorMessage(e, '일정을 등록하지 못했어요.'))
      err.userMessage = err.message
      throw err
    }
    const target = parseDateString(created.eventDate)
    setEvents((cur) => [...cur, created])
    setViewYear(target.year)
    setViewMonth(target.month)
    setSelectedDate(created.eventDate)
    closeForm()
  }

  const handleDeleteEvent = async (targetEvent) => {
    if (!canEditCalendarEvent(targetEvent)) return
    try {
      if (hasServer && !initialEvents) {
        await deleteCalendarEventApi(targetEvent.id)
      } else {
        await deleteCalendarEvent(targetEvent.id)
      }
    } catch (e) {
      const err = new Error(calendarErrorMessage(e, '일정을 삭제하지 못했어요.'))
      err.userMessage = err.message
      throw err
    }
    setEvents((cur) => cur.filter((item) => item.id !== targetEvent.id))
    closeForm()
  }

  const handleRequestClose = () => {
    if (formOpen) {
      closeForm()
      return
    }
    onClose?.()
  }

  const fallbackAction = (label) => () => showDialog(label, '준비 중인 화면이에요')

  const handleTab = (tab) => {
    if (onPressTab) {
      onPressTab(tab)
      return
    }
    if (tab.key === 'home') {
      onClose?.()
      return
    }
    if (tab.key !== 'calendar') {
      showDialog(tab.label, '준비 중인 화면이에요')
    }
  }

  const body = (
    <View style={[styles.root, showTopBar && { paddingTop: insets.top }]}>
      {showTopBar && (
        <TopBar
          coins={coins}
          hasUnread={hasUnread}
          onPressCoin={onPressCoin ?? fallbackAction('상점')}
          onPressBuyCoin={onPressBuyCoin ?? fallbackAction('코인 충전')}
        />
      )}

      <View style={styles.screen}>
        <View style={styles.subHeader}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>공유 캘린더</Text>
            {loading ? <ActivityIndicator size="small" color={CALENDAR_COLORS.primary} /> : null}
          </View>
          <Pressable
            onPress={handleAddEvent}
            hitSlop={6}
            style={({ pressed }) => [styles.headerAddBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="새 일정 추가"
          >
            <Text style={styles.headerAddText}>+ 일정</Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, !showTabBar && { paddingBottom: 24 + insets.bottom }]}
          showsVerticalScrollIndicator={false}
        >
          {loadError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{loadError}</Text>
              <Pressable
                onPress={() => loadMonthEvents(viewYear, viewMonth)}
                style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={styles.retryBtnText}>다시 시도</Text>
              </Pressable>
            </View>
          ) : null}
          <CalendarGrid
            year={viewYear}
            month={viewMonth}
            today={today}
            selectedDate={selectedDate}
            events={displayEvents}
            isCurrentMonth={isCurrentMonth}
            onPrevMonth={() => moveMonth(-1)}
            onNextMonth={() => moveMonth(1)}
            onJumpToday={handleJumpToday}
            onSelectDate={handleSelectDate}
          />

          <DayEventList
            selectedDate={selectedDate}
            isToday={selectedDate === today}
            events={selectedEvents}
            onPressAdd={handleAddEvent}
            onPressEvent={handleSelectEvent}
          />
        </ScrollView>
      </View>

      {showTabBar && <TabBar current="calendar" onPressTab={handleTab} />}

      <EventFormSheet
        visible={formOpen}
        initialDate={selectedDate}
        initialEvent={editingEvent}
        onCancel={closeForm}
        onSubmit={handleSubmitEvent}
        onDelete={handleDeleteEvent}
      />
    </View>
  )

  if (visible === undefined) return body

  return (
    <Modal visible={visible} animationType="none" statusBarTranslucent onRequestClose={handleRequestClose}>
      {body}
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.white,
  },
  screen: {
    flex: 1,
    backgroundColor: CALENDAR_COLORS.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: CALENDAR_COLORS.border,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 16,
    backgroundColor: CALENDAR_COLORS.bg,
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
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F3C7C7',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 11.5,
    color: '#A62D2D',
  },
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: CALENDAR_COLORS.primary,
  },
  retryBtnText: {
    fontSize: 11,
    color: colors.white,
  },
  headerAddBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: CALENDAR_COLORS.primary,
  },
  headerAddText: {
    fontSize: 12,
    color: colors.white,
  },
  pressed: {
    opacity: 0.8,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
  },
})
