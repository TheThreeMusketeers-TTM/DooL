import { parseDateString, shiftMonth, toDateString } from '../../utils/calendar.js'
import { todayKST } from '../../utils/dday.js'

// 공유 캘린더 전용 디자인 토큰 (DL-55 디자인 시스템 기준)
export const CALENDAR_COLORS = {
  bg: '#F8F7F4',
  card: '#FFFFFF',
  border: '#E5E3DD',
  primary: '#7C69C4',
  primarySoft: '#F1EEF9',
  primaryBorder: '#CFC6EE',
  todayBg: '#F4F1FC',
  sunday: '#D96B78',
  saturday: '#6B7FD7',
  outsideText: '#C9C5BC',
}

// 카테고리 기본 정의 (개인 일정은 작성자 me/partner에 따라 색상을 다르게 구분한다)
export const CALENDAR_CATEGORIES = {
  DATE: { key: 'DATE', label: '데이트', color: '#A1CE5D', softBg: '#F1F8E6', textColor: '#4E731A' },
  PERSONAL: { key: 'PERSONAL', label: '개인 일정', color: '#F5C451', softBg: '#FEF8E6', textColor: '#8C6200' },
  ANNIVERSARY: { key: 'ANNIVERSARY', label: '기념일', color: '#E98AA6', softBg: '#FDECF1', textColor: '#A83F62' },
  TRAVEL: { key: 'TRAVEL', label: '여행', color: '#64B5F6', softBg: '#EAF5FE', textColor: '#1E6CA8' },
  ETC: { key: 'ETC', label: '기타', color: '#7C69C4', softBg: '#F1EEF9', textColor: '#5B49A3' },
}

export const PARTNER_PERSONAL_STYLE = {
  key: 'PERSONAL',
  label: '개인 일정',
  color: '#FF9E7D',
  softBg: '#FFF0EA',
  textColor: '#B5532E',
}

// 달력 하단 색상 범례 (내 개인 일정과 상대방 개인 일정을 색으로 구분해 표시)
export const CALENDAR_LEGEND_ITEMS = [
  { key: 'DATE', label: '데이트', color: CALENDAR_CATEGORIES.DATE.color },
  { key: 'PERSONAL_ME', label: '내 일정', color: CALENDAR_CATEGORIES.PERSONAL.color },
  { key: 'PERSONAL_PARTNER', label: '상대 일정', color: PARTNER_PERSONAL_STYLE.color },
  { key: 'ANNIVERSARY', label: '기념일', color: CALENDAR_CATEGORIES.ANNIVERSARY.color },
  { key: 'TRAVEL', label: '여행', color: CALENDAR_CATEGORIES.TRAVEL.color },
  { key: 'ETC', label: '기타', color: CALENDAR_CATEGORIES.ETC.color },
]

export function getCategoryMeta(categoryKey, colorCode, creatorId = 'me') {
  const isPartnerPersonal = categoryKey === 'PERSONAL' && creatorId === 'partner'
  const preset = isPartnerPersonal
    ? PARTNER_PERSONAL_STYLE
    : (CALENDAR_CATEGORIES[categoryKey] ?? CALENDAR_CATEGORIES.ETC)
  return {
    ...preset,
    color: colorCode || preset.color,
  }
}

function lastDayOfMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function safeDate(year, month, day) {
  return toDateString(year, month, Math.min(Math.max(1, day), lastDayOfMonth(year, month)))
}

/**
 * 공유 캘린더 API(DL-59/DL-60) 연결 전까지 사용하는 월간 목(Mock) 일정 데이터.
 * - 단일 일정은 eventDate만 사용하고, 연속 일정은 선택 필드 endDate를 함께 둔다.
 * - 월 내 연속 일정(예: 21일~24일)과 월/연도 경계를 넘는 연속 일정(예: 말일~다음 달 3일)을 포함해 UI를 바로 검증할 수 있게 한다.
 */
export function createInitialCalendarEvents(baseDate = todayKST()) {
  const { year, month, day } = parseDateString(baseDate)
  const prev = shiftMonth(year, month, -1)
  const next = shiftMonth(year, month, 1)
  const monthLast = lastDayOfMonth(year, month)

  const busyDay = day === 14 ? 15 : 14
  const dateDay1 = day === 5 ? 6 : 5

  return [
    // 월 내 연속 일정 예시 (예: 12월 21일 ~ 12월 24일)
    {
      id: 'evt-range-in-month',
      coupleId: 'couple-1',
      creatorId: 'me',
      creatorName: '민지',
      category: 'TRAVEL',
      colorCode: CALENDAR_CATEGORIES.TRAVEL.color,
      title: '겨울 부산 3박 4일 여행',
      eventDate: safeDate(year, month, 21),
      endDate: safeDate(year, month, 24),
      memo: '해운대 숙소 체크인 오후 3시',
    },
    // 월/연도 경계를 넘어 이어지는 연속 일정 예시 (예: 12월 31일 ~ 1월 3일)
    {
      id: 'evt-range-cross-month',
      coupleId: 'couple-1',
      creatorId: 'partner',
      creatorName: '준호',
      category: 'ANNIVERSARY',
      colorCode: CALENDAR_CATEGORIES.ANNIVERSARY.color,
      title: '연말·새해 호캉스',
      eventDate: toDateString(year, month, monthLast),
      endDate: safeDate(next.year, next.month, 3),
      memo: '새해 일출 같이 보기',
    },
    {
      id: 'evt-today-1',
      coupleId: 'couple-1',
      creatorId: 'me',
      creatorName: '민지',
      category: 'DATE',
      colorCode: CALENDAR_CATEGORIES.DATE.color,
      title: '저녁 파스타 데이트',
      eventDate: baseDate,
      memo: '오후 7시 연남동 예약',
    },
    {
      id: 'evt-today-2',
      coupleId: 'couple-1',
      creatorId: 'partner',
      creatorName: '준호',
      category: 'PERSONAL',
      colorCode: PARTNER_PERSONAL_STYLE.color,
      title: '치과 정기 검진',
      eventDate: baseDate,
      memo: '오전 11시',
    },
    {
      id: 'evt-early-1',
      coupleId: 'couple-1',
      creatorId: 'me',
      creatorName: '민지',
      category: 'ANNIVERSARY',
      colorCode: CALENDAR_CATEGORIES.ANNIVERSARY.color,
      title: '첫 만남 기념 저녁',
      eventDate: safeDate(year, month, dateDay1),
      memo: '작은 꽃다발 준비하기',
    },
    // 한 날짜에 4개의 일정이 몰린 예시 (최대 노출 트랙 3줄 제한 및 '+1' 말줄임 확인)
    {
      id: 'evt-busy-1',
      coupleId: 'couple-1',
      creatorId: 'me',
      creatorName: '민지',
      category: 'DATE',
      colorCode: CALENDAR_CATEGORIES.DATE.color,
      title: '성수 팝업스토어 구경',
      eventDate: safeDate(year, month, busyDay),
      memo: '오후 1시 입장',
    },
    {
      id: 'evt-busy-2',
      coupleId: 'couple-1',
      creatorId: 'partner',
      creatorName: '준호',
      category: 'PERSONAL',
      colorCode: PARTNER_PERSONAL_STYLE.color,
      title: '미용실 예약',
      eventDate: safeDate(year, month, busyDay),
      memo: '오전 10시 30분',
    },
    {
      id: 'evt-busy-3',
      coupleId: 'couple-1',
      creatorId: 'me',
      creatorName: '민지',
      category: 'ANNIVERSARY',
      colorCode: CALENDAR_CATEGORIES.ANNIVERSARY.color,
      title: '커플 포토부스 찍기',
      eventDate: safeDate(year, month, busyDay),
      memo: null,
    },
    {
      id: 'evt-busy-4',
      coupleId: 'couple-1',
      creatorId: 'partner',
      creatorName: '준호',
      category: 'ETC',
      colorCode: CALENDAR_CATEGORIES.ETC.color,
      title: '선물 픽업',
      eventDate: safeDate(year, month, busyDay),
      memo: '저녁 6시 전 수령',
    },
    // 이전 달 / 다음 달 이동 시 확인용 샘플 일정
    {
      id: 'evt-prev-1',
      coupleId: 'couple-1',
      creatorId: 'me',
      creatorName: '민지',
      category: 'DATE',
      colorCode: CALENDAR_CATEGORIES.DATE.color,
      title: '한강 피크닉',
      eventDate: safeDate(prev.year, prev.month, 18),
      memo: '돗자리 챙기기',
    },
    {
      id: 'evt-next-1',
      coupleId: 'couple-1',
      creatorId: 'partner',
      creatorName: '준호',
      category: 'TRAVEL',
      colorCode: CALENDAR_CATEGORIES.TRAVEL.color,
      title: '제주도 항공권 예매',
      eventDate: safeDate(next.year, next.month, 10),
      memo: '오전 특가 확인',
    },
  ]
}

const MOCK_SAVE_DELAY_MS = 250
let localEventSeq = 1

/**
 * 새 일정 등록 (목 구현).
 * 추후 DL-60(API 연결)에서 이 함수 내부만 POST /api/calendar/events 요청으로 교체한다.
 */
export async function createCalendarEvent({ title, eventDate, endDate, category, colorCode, memo, creatorId = 'me', creatorName = '민지' }) {
  await new Promise((resolve) => setTimeout(resolve, MOCK_SAVE_DELAY_MS))
  const meta = getCategoryMeta(category, colorCode, creatorId)
  const normalizedEnd = endDate && endDate > eventDate ? endDate : null
  const trimmedMemo = String(memo ?? '').trim()

  return {
    id: `evt-local-${Date.now()}-${localEventSeq++}`,
    coupleId: 'couple-1',
    creatorId,
    creatorName,
    category: meta.key,
    colorCode: colorCode || meta.color,
    title: String(title).trim(),
    eventDate,
    ...(normalizedEnd ? { endDate: normalizedEnd } : {}),
    memo: trimmedMemo || null,
  }
}

/**
 * 등록된 일정 수정 (목 구현).
 * 추후 DL-60(API 연결)에서 이 함수 내부만 PATCH/PUT /api/calendar/events/:id 요청으로 교체한다.
 */
export async function updateCalendarEvent(existingEvent, { title, eventDate, endDate, category, colorCode, memo }) {
  await new Promise((resolve) => setTimeout(resolve, MOCK_SAVE_DELAY_MS))
  const creatorId = existingEvent.creatorId ?? 'me'
  // 상대방이 만든 공동 일정을 개인 일정으로 바꿔 잠기는 상황을 방지한다.
  const isPartnerShared = creatorId !== 'me' && existingEvent.category !== 'PERSONAL'
  const safeCategory = isPartnerShared && category === 'PERSONAL' ? existingEvent.category : category
  const meta = getCategoryMeta(safeCategory, isPartnerShared && category === 'PERSONAL' ? null : colorCode, creatorId)
  const normalizedEnd = endDate && endDate > eventDate ? endDate : null
  const trimmedMemo = String(memo ?? '').trim()

  const updated = {
    ...existingEvent,
    category: meta.key,
    colorCode: meta.color,
    title: String(title).trim(),
    eventDate,
    memo: trimmedMemo || null,
  }
  if (normalizedEnd) updated.endDate = normalizedEnd
  else delete updated.endDate

  return updated
}

/**
 * 등록된 일정 삭제 (목 구현).
 * 추후 DL-60(API 연결)에서 이 함수 내부만 DELETE /api/calendar/events/:id 요청으로 교체한다.
 */
export async function deleteCalendarEvent(eventId) {
  await new Promise((resolve) => setTimeout(resolve, MOCK_SAVE_DELAY_MS))
  return { id: eventId }
}
