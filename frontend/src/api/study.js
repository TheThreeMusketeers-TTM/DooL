import { hasServer, request } from './client.js'

// 공부방. 서버 주소가 없으면 앱 안의 가짜 데이터로 동작한다

const mock = {
  startedAt: null,
  todaySeconds: 6416,
  partnerSince: Date.now() - 5050 * 1000,
  bet: '마라탕 사기',
  todos: [
    { id: 1, content: '영어 단어 50개 외우기', done: true },
    { id: 2, content: '수학 문제집 3쪽', done: true },
    { id: 3, content: '한국사 요약 정리', done: false },
  ],
}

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

/** 켜 놓고 잊은 타이머를 기록 없이 버린다 */
export async function discardStudy() {
  if (hasServer) return request('POST', '/api/study/discard')
  mock.startedAt = null
  return mockRoom()
}

/**
 * 이번 주 현황과 내기 내용. lastBet은 결과가 정해진 지난주 내기 (loser가 null이면 비김)
 * @returns {Promise<{ today, weekStart, me, partner, bet: string|null, lastBet: { content: string, loser: 'me'|'partner'|null }|null }>}
 */
export async function fetchStudyBoard() {
  if (!hasServer) return { ...MOCK_WEEK, bet: mock.bet, lastBet: { content: '설거지 하기', loser: 'partner' } }
  const [week, bet] = await Promise.all([request('GET', '/api/study/week'), request('GET', '/api/study/bet')])
  const last = bet.lastWeek
  const loser = last?.loserId == null ? null : last.loserId === week.me.userId ? 'me' : 'partner'
  return { ...week, bet: bet.thisWeek?.content ?? null, lastBet: last?.settled ? { content: last.content, loser } : null }
}

/** 이번 주 내기를 정하거나 바꾼다 */
export async function saveBet(content) {
  if (hasServer) await request('PUT', '/api/study/bet', { content })
  else mock.bet = content
}

/** 오늘 할 일. @returns {Promise<{ me: Todo[], partner: Todo[] }>} Todo = { id, content, done } */
export async function fetchTodos() {
  if (hasServer) return request('GET', '/api/study/todos')
  return { me: [...mock.todos], partner: [{ id: -1, content: '전공 과제 끝내기', done: false }] }
}

export async function addTodo(content) {
  if (hasServer) return request('POST', '/api/study/todos', { content })
  const todo = { id: Date.now(), content, done: false }
  mock.todos.push(todo)
  return todo
}

export async function checkTodo(id, done) {
  if (hasServer) return request('PATCH', `/api/study/todos/${id}`, { done })
  mock.todos = mock.todos.map((t) => (t.id === id ? { ...t, done } : t))
  return mock.todos.find((t) => t.id === id)
}

export async function deleteTodo(id) {
  if (hasServer) await request('DELETE', `/api/study/todos/${id}`)
  else mock.todos = mock.todos.filter((t) => t.id !== id)
}
