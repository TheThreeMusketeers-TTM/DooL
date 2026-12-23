import { hasServer, request } from './client.js'

// 공부방. 서버 주소가 없으면 앱 안의 가짜 데이터로 동작한다

const mock = { startedAt: null, todaySeconds: 6416, partnerSince: Date.now() - 5050 * 1000 }

function mockRoom() {
  const session = mock.startedAt ? Math.floor((Date.now() - mock.startedAt) / 1000) : 0
  const partner = Math.floor((Date.now() - mock.partnerSince) / 1000)
  return {
    me: { studying: mock.startedAt != null, sessionSeconds: session, todaySeconds: mock.todaySeconds + session },
    partner: { studying: true, sessionSeconds: partner, todaySeconds: partner },
  }
}

const MOCK_WEEK = {
  today: '2026-12-17',
  weekStart: '2026-12-14',
  me: { dailySeconds: [7200, 9900, 8220, 6420, 0, 0, 0], totalSeconds: 31740, streakDays: 5 },
  partner: { dailySeconds: [8400, 7200, 11100, 12000, 0, 0, 0], totalSeconds: 38700, streakDays: 5 },
}

/** @returns {Promise<{ me, partner }>} 각각 { studying, sessionSeconds, todaySeconds } */
export async function fetchStudyRoom() {
  return hasServer ? request('GET', '/api/study/room') : mockRoom()
}

export async function startStudy() {
  if (hasServer) return request('POST', '/api/study/start')
  mock.startedAt ??= Date.now()
  return mockRoom()
}

export async function stopStudy() {
  if (hasServer) return request('POST', '/api/study/stop')
  if (mock.startedAt) mock.todaySeconds = mockRoom().me.todaySeconds
  mock.startedAt = null
  return mockRoom()
}

/** 이번 주 현황과 내기 내용. @returns {Promise<{ today, weekStart, me, partner, bet: string|null }>} */
export async function fetchStudyBoard() {
  if (!hasServer) return { ...MOCK_WEEK, bet: '마라탕 사기' }
  const [week, bet] = await Promise.all([request('GET', '/api/study/week'), request('GET', '/api/study/bet')])
  return { ...week, bet: bet.thisWeek?.content ?? null }
}
