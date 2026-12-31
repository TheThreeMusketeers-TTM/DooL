// 월간 캘린더 날짜 계산 및 주간 연속 일정 바 배치 유틸.
// 날짜는 모두 'YYYY-MM-DD' 문자열(한국 시간 기준)로 다룬다.

export const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']
export const EVENT_TITLE_MAX = 30
export const EVENT_MEMO_MAX = 80

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const DAY_MS = 24 * 60 * 60 * 1000
const pad2 = (n) => String(n).padStart(2, '0')

export function toDateString(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`
}

// 'YYYY-MM-DD' → { year, month, day } (month는 1~12)
export function parseDateString(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number)
  return { year, month, day }
}

function toDayNumber(dateStr) {
  const { year, month, day } = parseDateString(dateStr)
  return Date.UTC(year, month - 1, day) / DAY_MS
}

function fromDayNumber(dayNum) {
  return new Date(dayNum * DAY_MS).toISOString().slice(0, 10)
}

// 일정의 종료일 (endDate가 없거나 시작일보다 이전이면 시작일과 같은 하루 일정으로 취급)
export function getEventEndDate(event) {
  if (event.endDate && event.endDate >= event.eventDate) return event.endDate
  return event.eventDate
}

// 달력 헤더용: 'YYYY년 MM월' (예: '2026년 12월')
export function formatYearMonth(year, month) {
  return `${year}년 ${pad2(month)}월`
}

// 선택된 날짜 패널 헤더용: 'MM월 DD일 (요일)'
export function formatSelectedDate(dateStr) {
  const { year, month, day } = parseDateString(dateStr)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return `${month}월 ${day}일 (${WEEKDAY_LABELS[weekday]})`
}

// 연속 일정 기간 라벨 (하루 일정이면 null, 연도가 다르면 연도까지 표시)
export function formatEventRange(eventDate, endDate) {
  if (!endDate || endDate <= eventDate) return null
  const start = parseDateString(eventDate)
  const end = parseDateString(endDate)
  const days = toDayNumber(endDate) - toDayNumber(eventDate) + 1

  if (start.year !== end.year) {
    return `${start.year}.${pad2(start.month)}.${pad2(start.day)} ~ ${end.year}.${pad2(end.month)}.${pad2(end.day)} (${days}일)`
  }
  return `${pad2(start.month)}.${pad2(start.day)} ~ ${pad2(end.month)}.${pad2(end.day)} (${days}일)`
}

// 월 이동 (delta: -1 이전 달, +1 다음 달)
export function shiftMonth(year, month, delta) {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1))
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 }
}

/**
 * 해당 연·월의 월간 달력 셀 배열을 만든다 (일요일 시작, 7열 주 단위).
 * 앞뒤 빈 칸은 이전 달·다음 달 날짜로 채워 그리드 정렬을 유지한다.
 * @returns {Array<{ date: string, day: number, inCurrentMonth: boolean, weekday: number }>}
 */
export function buildMonthGrid(year, month) {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7

  const prev = shiftMonth(year, month, -1)
  const prevMonthDays = new Date(Date.UTC(prev.year, prev.month, 0)).getUTCDate()
  const next = shiftMonth(year, month, 1)

  const cells = []
  for (let i = 0; i < totalCells; i++) {
    const weekday = i % 7
    const dayOffset = i - firstWeekday + 1

    if (dayOffset < 1) {
      const day = prevMonthDays + dayOffset
      cells.push({
        date: toDateString(prev.year, prev.month, day),
        day,
        inCurrentMonth: false,
        weekday,
      })
    } else if (dayOffset > daysInMonth) {
      const day = dayOffset - daysInMonth
      cells.push({
        date: toDateString(next.year, next.month, day),
        day,
        inCurrentMonth: false,
        weekday,
      })
    } else {
      cells.push({
        date: toDateString(year, month, dayOffset),
        day: dayOffset,
        inCurrentMonth: true,
        weekday,
      })
    }
  }
  return cells
}

// 특정 날짜에 걸치는 모든 일정(자동 기념일 + 단일/연속 일정 포함)을 돌려준다.
// 자동 기념일 → 연속 일정 → 일반 일정 순으로 정렬한다.
export function getEventsForDate(events, dateStr) {
  return events
    .filter((event) => event.eventDate <= dateStr && dateStr <= getEventEndDate(event))
    .sort((a, b) => {
      const autoA = a.isAutoAnniversary ? 1 : 0
      const autoB = b.isAutoAnniversary ? 1 : 0
      if (autoA !== autoB) return autoB - autoA
      const spanA = toDayNumber(getEventEndDate(a)) - toDayNumber(a.eventDate)
      const spanB = toDayNumber(getEventEndDate(b)) - toDayNumber(b.eventDate)
      if (spanA !== spanB) return spanB - spanA
      return a.eventDate.localeCompare(b.eventDate) || a.id.localeCompare(b.id)
    })
}

/**
 * 한 주(7일)에 표시할 색상 띠(단일/연속 일정)의 트랙(lane)과 초과 개수(+N)를 계산한다.
 * - 긴 연속 일정이 위쪽 트랙에 먼저 자리 잡아 주가 바뀌어도 안정적으로 이어 보인다.
 * - maxLanes를 초과한 일정은 각 날짜의 overflowByCol에 누적해 '+N'으로 표시한다.
 */
export function buildWeekBars(weekCells, events, maxLanes = 3) {
  const weekStart = weekCells[0].date
  const weekEnd = weekCells[6].date
  const colByDate = {}
  weekCells.forEach((cell, idx) => {
    colByDate[cell.date] = idx
  })

  const overlapping = events
    .filter((event) => {
      const end = getEventEndDate(event)
      return event.eventDate <= weekEnd && end >= weekStart
    })
    .sort((a, b) => {
      const spanA = toDayNumber(getEventEndDate(a)) - toDayNumber(a.eventDate)
      const spanB = toDayNumber(getEventEndDate(b)) - toDayNumber(b.eventDate)
      if (spanA !== spanB) return spanB - spanA
      return a.eventDate.localeCompare(b.eventDate) || a.id.localeCompare(b.id)
    })

  const lanes = []
  const bars = []
  const overflowByCol = [0, 0, 0, 0, 0, 0, 0]
  const countByCol = [0, 0, 0, 0, 0, 0, 0]

  for (const event of overlapping) {
    const start = event.eventDate
    const end = getEventEndDate(event)
    const clampedStart = start < weekStart ? weekStart : start
    const clampedEnd = end > weekEnd ? weekEnd : end
    const startCol = colByDate[clampedStart]
    const endCol = colByDate[clampedEnd]

    for (let c = startCol; c <= endCol; c++) {
      countByCol[c] += 1
    }

    let assignedLane = -1
    for (let laneIdx = 0; laneIdx < maxLanes; laneIdx++) {
      if (!lanes[laneIdx]) lanes[laneIdx] = [false, false, false, false, false, false, false]
      let free = true
      for (let c = startCol; c <= endCol; c++) {
        if (lanes[laneIdx][c]) {
          free = false
          break
        }
      }
      if (free) {
        assignedLane = laneIdx
        break
      }
    }

    if (assignedLane !== -1) {
      for (let c = startCol; c <= endCol; c++) {
        lanes[assignedLane][c] = true
      }
      bars.push({
        event,
        lane: assignedLane,
        startCol,
        endCol,
        span: endCol - startCol + 1,
        continuesLeft: start < weekStart,
        continuesRight: end > weekEnd,
        isMultiDay: end > start,
      })
    } else {
      for (let c = startCol; c <= endCol; c++) {
        overflowByCol[c] += 1
      }
    }
  }

  return { bars, overflowByCol, countByCol }
}

export function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_PATTERN.test(dateStr)) return false
  const { year, month, day } = parseDateString(dateStr)
  if (month < 1 || month > 12) return false
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return day >= 1 && day <= lastDay
}

/**
 * 일정 등록·수정 입력값 유효성 검사.
 * 필수값(제목, 시작일) 누락이나 종료일 역전을 잡아 안내 문구를 돌려준다.
 */
export function validateEventInput({ title, eventDate, endDate }) {
  const trimmedTitle = String(title ?? '').trim()
  if (!trimmedTitle) {
    return { valid: false, field: 'title', message: '일정 제목을 입력해 주세요.' }
  }
  if (trimmedTitle.length > EVENT_TITLE_MAX) {
    return { valid: false, field: 'title', message: `일정 제목은 ${EVENT_TITLE_MAX}자까지 입력할 수 있어요.` }
  }
  if (!isValidDateString(eventDate)) {
    return { valid: false, field: 'eventDate', message: '날짜를 선택해 주세요.' }
  }
  if (endDate) {
    if (!isValidDateString(endDate)) {
      return { valid: false, field: 'endDate', message: '종료 날짜 형식이 올바르지 않아요.' }
    }
    if (endDate < eventDate) {
      return { valid: false, field: 'endDate', message: '종료일은 시작일보다 같거나 뒤여야 해요.' }
    }
  }
  return { valid: true, field: null, message: null }
}

/**
 * 사귄 날짜(startedOn) 기준으로 [rangeStart, rangeEnd] 범위에 포함되는
 * 100일 단위(100일, 200일, ...)와 N주년(1주년, 2주년, ...) 기념일을 계산한다.
 * - 홈 화면 D-Day(utils/dday.js)와 동일한 기준: 사귄 날 = D+1, 100일 = 사귄 날 + 99일
 * - 윤년 2월 29일 시작 시 평년 주년은 2월 28일로 처리한다.
 * @returns {Array<{ key: string, kind: 'day'|'year', count: number, label: string, date: string }>}
 */
export function getAnniversariesInRange(startedOn, rangeStart, rangeEnd) {
  if (!isValidDateString(startedOn) || !isValidDateString(rangeStart) || !isValidDateString(rangeEnd)) {
    return []
  }
  if (rangeEnd < startedOn || rangeEnd < rangeStart) return []

  const startDay = toDayNumber(startedOn)
  const rangeStartDay = toDayNumber(rangeStart)
  const rangeEndDay = toDayNumber(rangeEnd)
  const result = []

  // 100일 단위 (100일 = startDay + 99)
  const minMultiple = Math.max(100, Math.ceil((rangeStartDay - startDay + 1) / 100) * 100)
  for (let n = minMultiple; startDay + n - 1 <= rangeEndDay; n += 100) {
    result.push({
      key: `d${n}`,
      kind: 'day',
      count: n,
      label: `${n}일`,
      date: fromDayNumber(startDay + n - 1),
    })
  }

  // N주년 (윤년 2월 29일 시작 → 평년 2월 28일)
  const startParts = parseDateString(startedOn)
  const rangeStartYear = parseDateString(rangeStart).year
  const rangeEndYear = parseDateString(rangeEnd).year
  const firstYear = Math.max(startParts.year + 1, rangeStartYear)

  for (let y = firstYear; y <= rangeEndYear; y++) {
    const years = y - startParts.year
    const lastDay = new Date(Date.UTC(y, startParts.month, 0)).getUTCDate()
    const date = toDateString(y, startParts.month, Math.min(startParts.day, lastDay))
    if (date >= rangeStart && date <= rangeEnd) {
      result.push({
        key: `y${years}`,
        kind: 'year',
        count: years,
        label: `${years}주년`,
        date,
      })
    }
  }

  result.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key))
  return result
}

/**
 * 계산된 100일·주년 기념일을 캘린더 표시용 읽기 전용 가상 일정 객체로 변환한다.
 * DB나 사용자 일정 상태에 저장하지 않고 조회 시 실시간으로 합쳐 표시한다.
 */
export function buildAutoAnniversaryEvents(startedOn, rangeStart, rangeEnd, colorCode = '#E98AA6') {
  const list = getAnniversariesInRange(startedOn, rangeStart, rangeEnd)
  const sinceText = isValidDateString(startedOn) ? startedOn.replaceAll('-', '.') : ''

  return list.map((item) => ({
    id: `auto-anniv-${item.key}-${item.date}`,
    category: 'ANNIVERSARY',
    colorCode,
    title: `${item.label} 기념일`,
    anniversaryLabel: item.label,
    anniversaryKind: item.kind,
    eventDate: item.date,
    memo: `${sinceText}부터 함께한 ${item.label}`,
    isAutoAnniversary: true,
    readOnly: true,
  }))
}

/**
 * 일정 수정·삭제 가능 여부.
 * - 자동 계산된 기념일(읽기 전용)은 수정·삭제 불가
 * - 상대방의 개인 일정(PERSONAL && creatorId !== currentUserId)은 수정·삭제 불가
 * - 커플 공동 일정(데이트·기념일·여행·기타)과 본인의 개인 일정은 수정·삭제 가능
 */
export function canEditCalendarEvent(event, currentUserId = 'me') {
  if (!event || event.readOnly || event.isAutoAnniversary) return false
  if (typeof event.editable === 'boolean') return event.editable
  if (event.category === 'PERSONAL' && event.creatorId && event.creatorId !== currentUserId) {
    return false
  }
  return true
}
