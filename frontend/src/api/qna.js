import { todayKST } from '../utils/dday.js'
import { addDays } from '../utils/studyTime.js'
import { ApiError, hasServer, request } from './client.js'

// 1일 1문답 (DL-43~46 API). 서버 주소가 없으면 아래 가짜 상태로 동작한다.

const FAKE_DELAY_MS = 400
const FAKE_FAIL_TEXT = '오류'

/** 문답 콕 찌르기는 하루 3번까지 (서버 규칙) */
export const DAILY_POKES = 3
export const ANSWER_MAX = 500
export const REPLY_MAX = 120

// 가짜 모드의 화면 상태. 개발 중에는 기록 탭 오른쪽 위 날짜를 누를 때마다 다음 상태로 바뀐다
// 짝꿍만 답함 → 나만 → 둘 다 → 아무도 → 첫날 → 남은 질문 없음 → 네트워크 오류
const FAKE_STATES = ['PARTNER', 'ME', 'BOTH', 'NONE', 'FIRST', 'EMPTY', 'ERROR']
let fakeIndex = 0

export const canChangeFakeQna = __DEV__ && !hasServer

export function nextFakeQna() {
  fakeIndex = (fakeIndex + 1) % FAKE_STATES.length
  fake = startFake()
}

const FAKE_TODAY_CONTENT = '연인 사이에 꼭 지켜야 한다고 생각하는 약속은 뭐예요?'
const FAKE_ITEMS = [
  { coupleQuestionId: 212, no: 212, category: 'MEMORY', type: 'TEXT', content: '처음 만난 날 상대의 첫인상은 어땠어요?', status: 'BOTH' },
  { coupleQuestionId: 211, no: 211, category: 'PHOTO', type: 'PHOTO', content: '오늘의 하늘을 찍어 주세요', status: 'BOTH' },
  { coupleQuestionId: 210, no: 210, category: 'MEMORY', type: 'TEXT', content: '상대가 해 준 말 중에 아직도 기억나는 말이 있어요?', status: 'BOTH' },
  { coupleQuestionId: 209, no: 209, category: 'VALUES', type: 'TEXT', content: '다투고 나서 화해할 때 어떻게 해 주면 마음이 풀려요?', status: 'BOTH' },
  { coupleQuestionId: 208, no: 208, category: 'DAILY', type: 'TEXT', content: '요즘 자주 듣는 노래는 뭐예요?', status: 'BOTH' },
]

const FAKE_ME = { userId: 1, nickname: '민지' }
const FAKE_PARTNER = { userId: 2, nickname: '준호' }

// 지난 문답을 둘 다 답한 날이 며칠 전인지. 4일 전은 놓친 날이다 (아래 fakeStreak과 같다)
const FAKE_DAYS_AGO = { 212: 1, 211: 2, 210: 3, 209: 5, 208: 6 }

// 지난 문답의 답 [나, 짝꿍]
const FAKE_PAST_ANSWERS = {
  212: ['생각보다 말이 없어서 무서웠는데, 웃는 거 보고 바로 풀렸어', '목소리가 진짜 좋다고 생각했어. 지금도 그래'],
  210: ['네 속도대로 가도 된다고 해 준 말', '시험 망친 날 "그래도 너는 너야"라고 해 준 거'],
  209: ['먼저 안아 주면 바로 풀려', '잠깐 혼자 있을 시간을 주고, 그다음에 얘기해 주면 좋겠어'],
  208: ['네가 저번에 보내 준 노래만 계속 들어', '요즘은 조용한 피아노 곡'],
}

// 서버와 같은 모양의 한국 시각 '2026-12-26T21:03:00'
const fakeTime = (minutesAgo = 0) => new Date(Date.now() + (9 * 60 - minutesAgo) * 60_000).toISOString().slice(0, 19)

let fakeId = 1000
function fakeAnswer(content, minutesAgo) {
  const at = fakeTime(minutesAgo)
  return { id: ++fakeId, content, photoUrl: null, createdAt: at, updatedAt: at, edited: false }
}

// 지금 상태에서 시작하는 가짜 서버 내용. 답을 쓰거나 콕 찌르면 여기에 남는다
function startFake() {
  const state = FAKE_STATES[fakeIndex]
  const no = state === 'FIRST' ? 1 : 213
  const answers = {}
  const replies = {}
  for (const [id, [mine, theirs]] of Object.entries(FAKE_PAST_ANSWERS)) {
    const ago = FAKE_DAYS_AGO[id] * 24 * 60
    answers[id] = { me: fakeAnswer(mine, ago), partner: fakeAnswer(theirs, ago + 47) }
  }
  answers[no] = {
    me: state === 'ME' || state === 'BOTH' ? fakeAnswer('힘든 일이 있으면 숨기지 말고 바로 말해 주기', 3) : null,
    partner: state === 'PARTNER' || state === 'BOTH' ? fakeAnswer('아무리 바빠도 하루에 한 번은 목소리 듣기. 그게 제일 중요한 것 같아.', 25 * 60) : null,
  }
  if (state === 'BOTH') {
    const { me, partner } = answers[no]
    const reply = (answer, user, content, minutesAgo) => ({ id: ++fakeId, answerId: answer.id, userId: user.userId, content, createdAt: fakeTime(minutesAgo) })
    replies[partner.id] = [
      reply(partner, FAKE_ME, '오늘부터 전화 더 자주 할게 ㅎㅎ', 24 * 60),
      reply(partner, FAKE_PARTNER, '좋아! 자기 전에 하면 딱 좋겠다', 24 * 60 - 3),
      reply(partner, FAKE_ME, '바쁜 날에는 짧게라도 꼭 할게', 2),
      reply(partner, FAKE_PARTNER, '약속한 거다?', 1),
    ]
    replies[me.id] = [reply(me, FAKE_PARTNER, '알겠어, 나도 바로 말할게', 1)]
  }
  return { state, no, answers, replies, pokesLeft: DAILY_POKES }
}
let fake = startFake()

// 이번 주 월~일. 4일 전만 빼고 어제까지 매일 같이 답했다
function fakeStreak(first, both) {
  const today = new Date(`${todayKST()}T00:00:00Z`)
  const passed = (today.getUTCDay() + 6) % 7 // 월요일부터 지난 날 수
  const week = Array.from({ length: 7 }, (_, i) => {
    const ago = passed - i
    const date = new Date(today)
    date.setUTCDate(date.getUTCDate() - ago)
    return { date: date.toISOString().slice(0, 10), bothAnswered: ago === 0 ? both : ago > 0 && ago !== 4 && !first, today: ago === 0 }
  })
  return { streakDays: (first ? 0 : 3) + (both ? 1 : 0), week }
}

function fakeQnaHome() {
  const { state, no, answers, pokesLeft } = fake
  if (state === 'ERROR') throw new ApiError('NETWORK')
  const first = state === 'FIRST'
  const { me, partner } = answers[no]
  const both = Boolean(me && partner)
  const today = {
    coupleQuestionId: no,
    no,
    date: todayKST(),
    category: 'VALUES',
    type: 'TEXT',
    content: FAKE_TODAY_CONTENT,
    me: { ...FAKE_ME, answered: Boolean(me) },
    partner: { ...FAKE_PARTNER, answered: Boolean(partner) },
    remainingPokesToday: pokesLeft,
  }
  return {
    today: state === 'EMPTY' ? null : today,
    streak: fakeStreak(first, both),
    history: { answeredTogetherCount: (first ? 0 : 212) + (both ? 1 : 0), items: first ? [] : FAKE_ITEMS.map((it) => ({ ...it, bothAnsweredOn: addDays(todayKST(), -FAKE_DAYS_AGO[it.no]) })) },
  }
}

const fakeWait = () => new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))

function fakeDetail(id) {
  const item = FAKE_ITEMS.find((it) => it.coupleQuestionId === id) ?? { no: id, category: 'VALUES', type: 'TEXT', content: FAKE_TODAY_CONTENT }
  const { me, partner } = fake.answers[id]
  const bothAnswered = Boolean(me && partner)
  return {
    coupleQuestionId: id,
    no: item.no,
    category: item.category,
    type: item.type,
    content: item.content,
    bothAnswered,
    me: { ...FAKE_ME, answered: Boolean(me), answer: me },
    partner: { ...FAKE_PARTNER, answered: Boolean(partner), answer: bothAnswered ? partner : null },
  }
}

// 저장 실패를 보고 싶으면 '오류'라고만 쓰고 보낸다
function fakeSave(content) {
  if (content === FAKE_FAIL_TEXT) throw new ApiError('NETWORK')
}

/** 오늘의 질문. 준비된 질문을 다 썼으면 null */
async function fetchToday() {
  if (!hasServer) return fakeQnaHome().today
  try {
    return await request('GET', '/api/qna/today')
  } catch (e) {
    if (e.code === 'NO_QUESTION_LEFT') return null
    throw e
  }
}

/**
 * 기록 탭 홈에 필요한 것 전부. 실패: NOT_COUPLED, NETWORK
 * @returns {Promise<{
 *   today: { coupleQuestionId, no, date, category, type, content, me: { userId, nickname, answered }, partner: { userId, nickname, answered }, remainingPokesToday: number } | null,
 *   streak: { streakDays: number, week: { date: string, bothAnswered: boolean, today: boolean }[] },
 *   history: { answeredTogetherCount: number, items: { coupleQuestionId, no, category, type, content, status: 'BOTH'|'ME_ONLY'|'PARTNER_ONLY', bothAnsweredOn: string|null }[] },
 * }>} today가 null이면 남은 질문이 없는 것. week는 월~일, items는 최신순(답이 있으면 오늘 질문도 들어 있다)
 */
export async function fetchQnaHome() {
  if (hasServer) {
    const [today, streak, history] = await Promise.all([fetchToday(), request('GET', '/api/qna/streak'), request('GET', '/api/qna/history')])
    return { today, streak, history }
  }
  await fakeWait()
  return fakeQnaHome()
}

// 답 상태에 따라 화면에 더 필요한 것(남은 콕 수, 대화)을 붙인다. 못 받아도 답은 보여 줘야 하므로 실패하면 null로 둔다
async function withExtras(detail) {
  if (detail.bothAnswered) {
    const ids = [detail.me.answer.id, detail.partner.answer.id]
    const lists = await Promise.all(ids.map((id) => fetchTalk(id).catch(() => null)))
    return { ...detail, remainingPokes: null, talks: Object.fromEntries(ids.map((id, i) => [id, lists[i]])) }
  }
  const today = detail.me.answered ? await fetchToday().catch(() => null) : null
  return { ...detail, remainingPokes: today?.remainingPokesToday ?? null, talks: {} }
}

/**
 * 질문 하나와 두 사람의 답. 짝꿍 답 내용은 둘 다 답했을 때만 들어 있다. 실패: COUPLE_QUESTION_NOT_FOUND, NETWORK
 * @returns {Promise<{
 *   coupleQuestionId, no, category, type, content, bothAnswered: boolean,
 *   me: { userId, nickname, answered, answer: { id, content, createdAt, edited } | null }, partner: 같은 모양,
 *   remainingPokes: number | null,
 *   talks: Record<number, { id, answerId, userId, content, createdAt }[] | null>,
 * }>} remainingPokes는 나만 답했을 때 오늘 더 찌를 수 있는 수, talks는 답 id별 대화(답글). 못 받았으면 null
 */
export async function fetchQuestion(coupleQuestionId) {
  if (hasServer) return withExtras(await request('GET', `/api/qna/questions/${coupleQuestionId}`))
  await fakeWait()
  return withExtras(fakeDetail(coupleQuestionId))
}

/** 내 답 쓰기. fetchQuestion과 같은 모양을 돌려준다. 실패: ALREADY_ANSWERED, NETWORK */
export async function writeAnswer(coupleQuestionId, content) {
  if (hasServer) return withExtras(await request('POST', `/api/qna/questions/${coupleQuestionId}/answers`, { content }))
  await fakeWait()
  fakeSave(content)
  fake.answers[coupleQuestionId].me = fakeAnswer(content)
  return withExtras(fakeDetail(coupleQuestionId))
}

/** 내 답 고치기. 언제든 된다. fetchQuestion과 같은 모양을 돌려준다 */
export async function editAnswer(coupleQuestionId, answerId, content) {
  if (hasServer) return withExtras(await request('PATCH', `/api/qna/answers/${answerId}`, { content }))
  await fakeWait()
  fakeSave(content)
  const side = fake.answers[coupleQuestionId]
  side.me = { ...side.me, content, updatedAt: fakeTime(), edited: true }
  return withExtras(fakeDetail(coupleQuestionId))
}

/**
 * 짝꿍 콕 찌르기. 실패: POKE_LIMIT_EXCEEDED, PARTNER_ALREADY_ANSWERED, NETWORK
 * @returns {Promise<number>} 오늘 더 찌를 수 있는 수
 */
export async function sendPoke(coupleQuestionId) {
  if (hasServer) return (await request('POST', `/api/qna/questions/${coupleQuestionId}/pokes`)).remainingToday
  await fakeWait()
  if (fake.pokesLeft === 0) throw new ApiError('POKE_LIMIT_EXCEEDED')
  fake.pokesLeft -= 1
  return fake.pokesLeft
}

/** 답 하나에 달린 대화(답글). 오래된 것부터 */
export async function fetchTalk(answerId) {
  if (hasServer) return request('GET', `/api/qna/answers/${answerId}/replies`)
  return fake.replies[answerId] ?? []
}

/** 답 하나에 한마디 달기. 둘 다 답한 뒤에, 두 답 모두에 달 수 있다 */
export async function writeTalk(answerId, content) {
  if (hasServer) return request('POST', `/api/qna/answers/${answerId}/replies`, { content })
  await fakeWait()
  fakeSave(content)
  const reply = { id: ++fakeId, answerId, userId: FAKE_ME.userId, content, createdAt: fakeTime() }
  fake.replies[answerId] = [...(fake.replies[answerId] ?? []), reply]
  return reply
}
