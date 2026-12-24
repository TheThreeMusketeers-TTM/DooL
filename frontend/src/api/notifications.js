import { hasServer, request } from './client.js'

// 알림. 서버 주소가 없으면 앱 안의 가짜 데이터로 동작한다

const PAGE_SIZE = 20
const MINUTE = 60 * 1000
// 'YYYY-MM-DDTHH:mm:ss' (이 기기 시각). 서버가 주는 모양과 같다
const localTime = (date) => new Date(date.getTime() - date.getTimezoneOffset() * MINUTE).toISOString().slice(0, 19)
const ago = (minutes) => localTime(new Date(Date.now() - minutes * MINUTE))

const notification = (id, type, message, minutes, read = false) => ({
  id,
  type,
  message,
  targetId: null,
  createdAt: ago(minutes),
  readAt: read ? ago(minutes) : null,
})

// 이어 보기를 확인할 수 있게 지난 알림을 20개 넘게 넣어 둔다
const older = Array.from({ length: 22 }, (_, i) =>
  notification(22 - i, i % 2 ? 'LETTER' : 'STUDY', i % 2 ? '준호님의 편지가 도착했어요' : '준호님이 공부를 시작했어요', 60 * 24 * (5 + i), true),
)

let mock = [
  notification(26, 'STUDY', '준호님이 공부를 시작했어요', 5),
  notification(25, 'LETTER', '준호님의 편지가 도착했어요', 90),
  notification(24, 'BET', '지난 내기 결과가 나왔어요', 60 * 26, true),
  notification(23, 'PET', '펫이 Lv.3이 됐어요', 60 * 24 * 4, true),
  ...older,
]

const unreadCount = () => mock.filter((n) => !n.readAt).length

/**
 * 최신순 20개. 이어 받을 때는 마지막으로 받은 알림을 before로 넘긴다
 * @param {{ filter?: 'all'|'unread'|'read', type?: string, before?: { id, createdAt } }} [options] type이 없으면 모든 종류
 * @returns {Promise<{ items: { id, type, message, targetId: number|null, createdAt, readAt: string|null }[], hasNext: boolean, unreadCount: number }>}
 */
export async function fetchNotifications({ filter = 'all', type, before } = {}) {
  if (hasServer) {
    const cursor = before ? `&beforeAt=${encodeURIComponent(before.createdAt)}&beforeId=${before.id}` : ''
    return request('GET', `/api/notifications?filter=${filter}${type ? `&type=${type}` : ''}${cursor}`)
  }
  const found = mock
    .filter((n) => filter === 'all' || Boolean(n.readAt) === (filter === 'read'))
    .filter((n) => !type || n.type === type)
    .filter((n) => !before || n.createdAt < before.createdAt || (n.createdAt === before.createdAt && n.id < before.id))
  return { items: found.slice(0, PAGE_SIZE), hasNext: found.length > PAGE_SIZE, unreadCount: unreadCount() }
}

export async function readNotification(id) {
  if (hasServer) return request('POST', `/api/notifications/${id}/read`)
  mock = mock.map((n) => (n.id === id ? { ...n, readAt: n.readAt ?? ago(0) } : n))
  return mock.find((n) => n.id === id)
}

export async function readAllNotifications() {
  if (hasServer) return request('POST', '/api/notifications/read-all')
  mock = mock.map((n) => ({ ...n, readAt: n.readAt ?? ago(0) }))
  return null
}

export async function deleteNotifications(ids) {
  if (hasServer) return request('POST', '/api/notifications/delete', { ids })
  mock = mock.filter((n) => !ids.includes(n.id))
  return null
}

let mockSettings = { pushOn: true, quietStart: null, quietEnd: null, types: { LETTER: true, STUDY: true, BET: true, PET: true } }

/** @returns {Promise<{ pushOn: boolean, quietStart: string|null, quietEnd: string|null, types: Record<string, boolean> }>} */
export async function fetchNotificationSettings() {
  if (hasServer) return request('GET', '/api/notifications/settings')
  return mockSettings
}

export async function saveNotificationSettings(settings) {
  if (hasServer) return request('PUT', '/api/notifications/settings', settings)
  mockSettings = settings
  return mockSettings
}

export async function registerPushToken(token) {
  if (hasServer) return request('POST', '/api/notifications/tokens', { token })
  return null
}

export async function unregisterPushToken(token) {
  if (hasServer) return request('POST', '/api/notifications/tokens/delete', { token })
  return null
}
