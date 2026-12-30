import { getMe } from './auth.js'
import { hasServer, request } from './client.js'

// 공유 캘린더 API 클라이언트 (DL-60).
// 서버 주소(EXPO_PUBLIC_API_URL)가 없으면 기존 목 데이터(calendarMock.js)로 안전하게 폴백한다.

let cachedMyUserId = null

async function resolveMyUserId() {
  if (!hasServer) return null
  if (cachedMyUserId != null) return cachedMyUserId
  try {
    const me = await getMe()
    if (me?.id != null) cachedMyUserId = me.id
  } catch {
    // 조회 실패 시 editable 필드 기반으로 폴백한다
  }
  return cachedMyUserId
}

/** 로그아웃·계정 전환 시 캐시된 사용자 ID가 섞이지 않도록 최신 내 ID를 갱신한다 */
export function resetCalendarUserCache() {
  cachedMyUserId = null
}

/** 서버 CalendarEventResponse → 캘린더 UI 모델 변환 */
export function adaptCalendarEvent(dto, myUserId = null) {
  const isMine =
    myUserId != null
      ? dto.creatorId === myUserId
      : dto.category === 'PERSONAL'
        ? Boolean(dto.editable)
        : true

  const adapted = {
    id: dto.id,
    coupleId: dto.coupleId,
    creatorId: isMine ? 'me' : 'partner',
    rawCreatorId: dto.creatorId,
    creatorName: dto.creatorNickname ?? '',
    category: dto.category,
    colorCode: dto.colorCode,
    title: dto.title,
    eventDate: dto.startDate,
    memo: dto.memo ?? null,
    editable: Boolean(dto.editable),
    createdAt: dto.createdAt ?? null,
    updatedAt: dto.updatedAt ?? null,
  }
  if (dto.endDate && dto.endDate > dto.startDate) {
    adapted.endDate = dto.endDate
  }
  return adapted
}

/** 폼 입력값(draft) → 백엔드 CalendarEventRequest payload 변환 */
function toCalendarEventPayload(draft) {
  const startDate = draft.eventDate
  const endDate = draft.endDate && draft.endDate > startDate ? draft.endDate : null
  return {
    title: draft.title.trim(),
    startDate,
    endDate,
    category: draft.category,
    colorCode: draft.colorCode ?? null,
    memo: draft.memo?.trim() || null,
  }
}

/**
 * 월별 공유 캘린더 일정 조회 (GET /api/calendar/events?year=&month=).
 * 서버 주소가 없으면 null을 반환해 목 데이터를 유지한다.
 */
export async function fetchMonthlyEvents(year, month) {
  if (!hasServer) return null
  const [myUserId, data] = await Promise.all([
    resolveMyUserId(),
    request('GET', `/api/calendar/events?year=${encodeURIComponent(year)}&month=${encodeURIComponent(month)}`),
  ])
  const list = Array.isArray(data?.events) ? data.events : []
  return list.map((dto) => adaptCalendarEvent(dto, myUserId))
}

/**
 * 공유 캘린더 일정 등록 (POST /api/calendar/events).
 * 서버 주소가 없으면 null을 반환해 목 데이터 동작으로 폴백한다.
 */
export async function createCalendarEvent(draft) {
  if (!hasServer) return null
  const [myUserId, dto] = await Promise.all([
    resolveMyUserId(),
    request('POST', '/api/calendar/events', toCalendarEventPayload(draft)),
  ])
  return adaptCalendarEvent(dto, myUserId)
}

/**
 * 공유 캘린더 일정 수정 (PATCH /api/calendar/events/{eventId}).
 * 서버 주소가 없으면 null을 반환해 목 데이터 동작으로 폴백한다.
 */
export async function updateCalendarEvent(eventId, draft) {
  if (!hasServer) return null
  const [myUserId, dto] = await Promise.all([
    resolveMyUserId(),
    request('PATCH', `/api/calendar/events/${encodeURIComponent(eventId)}`, toCalendarEventPayload(draft)),
  ])
  return adaptCalendarEvent(dto, myUserId)
}

/**
 * 공유 캘린더 일정 삭제 (DELETE /api/calendar/events/{eventId}).
 * 서버 주소가 없으면 false를 반환해 목 데이터 동작으로 폴백한다.
 */
export async function deleteCalendarEvent(eventId) {
  if (!hasServer) return false
  await request('DELETE', `/api/calendar/events/${encodeURIComponent(eventId)}`)
  return true
}

/** 캘린더 API 오류 코드를 쉬운 한국어 문구로 바꾼다 */
export function calendarErrorMessage(
  error,
  fallback = '일정을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
) {
  switch (error?.code) {
    case 'NETWORK':
      return '서버와 연결할 수 없어요. 네트워크를 확인해 주세요.'
    case 'UNAUTHORIZED':
    case 'INVALID_TOKEN':
    case 'EXPIRED_TOKEN':
      return '로그인이 만료되었어요. 다시 로그인해 주세요.'
    case 'NOT_COUPLED':
      return '커플 연결 후 일정을 이용할 수 있어요.'
    case 'CALENDAR_EVENT_NOT_FOUND':
      return '이미 삭제되었거나 찾을 수 없는 일정이에요.'
    case 'NOT_MY_PERSONAL_EVENT':
      return '상대방의 개인 일정은 수정하거나 삭제할 수 없어요.'
    case 'INVALID_INPUT':
      return '일정 제목이나 날짜를 다시 확인해 주세요.'
    default:
      return fallback
  }
}
