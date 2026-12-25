import { todayKST } from '../utils/dday.js'
import { ApiError, hasServer, request } from './client.js'

// 1일 1문답 (DL-43·46 API). 서버 주소가 없으면 아래 가짜 상태로 동작한다.

const FAKE_DELAY_MS = 400

// 가짜 모드의 화면 상태. 개발 중에는 기록 탭 오른쪽 위 날짜를 누를 때마다 다음 상태로 바뀐다
// 짝꿍만 답함 → 나만 → 둘 다 → 아무도 → 첫날 → 남은 질문 없음 → 네트워크 오류
const FAKE_STATES = ['PARTNER', 'ME', 'BOTH', 'NONE', 'FIRST', 'EMPTY', 'ERROR']
let fakeIndex = 0

export const canChangeFakeQna = __DEV__ && !hasServer

export function nextFakeQna() {
  fakeIndex = (fakeIndex + 1) % FAKE_STATES.length
}

const FAKE_ITEMS = [
  { coupleQuestionId: 212, no: 212, category: 'MEMORY', type: 'TEXT', content: '처음 만난 날 상대의 첫인상은 어땠어요?', status: 'BOTH' },
  { coupleQuestionId: 211, no: 211, category: 'PHOTO', type: 'PHOTO', content: '오늘의 하늘을 찍어 주세요', status: 'BOTH' },
  { coupleQuestionId: 210, no: 210, category: 'MEMORY', type: 'TEXT', content: '상대가 해 준 말 중에 아직도 기억나는 말이 있어요?', status: 'BOTH' },
  { coupleQuestionId: 209, no: 209, category: 'VALUES', type: 'TEXT', content: '다투고 나서 화해할 때 어떻게 해 주면 마음이 풀려요?', status: 'BOTH' },
  { coupleQuestionId: 208, no: 208, category: 'DAILY', type: 'TEXT', content: '요즘 자주 듣는 노래는 뭐예요?', status: 'BOTH' },
]

// 이번 주 월~일. 4일 전만 빼고 어제까지 매일 같이 답했다
function fakeStreak(state) {
  const today = new Date(`${todayKST()}T00:00:00Z`)
  const passed = (today.getUTCDay() + 6) % 7 // 월요일부터 지난 날 수
  const first = state === 'FIRST'
  const both = state === 'BOTH'
  const week = Array.from({ length: 7 }, (_, i) => {
    const ago = passed - i
    const date = new Date(today)
    date.setUTCDate(date.getUTCDate() - ago)
    return { date: date.toISOString().slice(0, 10), bothAnswered: ago === 0 ? both : ago > 0 && ago !== 4 && !first, today: ago === 0 }
  })
  return { streakDays: first ? 0 : both ? 4 : 3, week }
}

function fakeQnaHome() {
  const state = FAKE_STATES[fakeIndex]
  if (state === 'ERROR') throw new ApiError('NETWORK')
  const first = state === 'FIRST'
  const no = first ? 1 : 213
  const today = {
    coupleQuestionId: no,
    no,
    date: todayKST(),
    category: 'VALUES',
    type: 'TEXT',
    content: '연인 사이에 꼭 지켜야 한다고 생각하는 약속은 뭐예요?',
    me: { userId: 1, nickname: '민지', answered: state === 'ME' || state === 'BOTH' },
    partner: { userId: 2, nickname: '준호', answered: state === 'PARTNER' || state === 'BOTH' },
  }
  return {
    today: state === 'EMPTY' ? null : today,
    streak: fakeStreak(state),
    history: first ? { answeredTogetherCount: 0, items: [] } : { answeredTogetherCount: state === 'BOTH' ? 213 : 212, items: FAKE_ITEMS },
  }
}

/** 오늘의 질문. 준비된 질문을 다 썼으면 null */
async function fetchToday() {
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
 *   today: { coupleQuestionId, no, date, category, type, content, me: { userId, nickname, answered }, partner: { userId, nickname, answered } } | null,
 *   streak: { streakDays: number, week: { date: string, bothAnswered: boolean, today: boolean }[] },
 *   history: { answeredTogetherCount: number, items: { coupleQuestionId, no, category, type, content, status: 'BOTH'|'ME_ONLY'|'PARTNER_ONLY' }[] },
 * }>} today가 null이면 남은 질문이 없는 것. week는 월~일, items는 최신순(답이 있으면 오늘 질문도 들어 있다)
 */
export async function fetchQnaHome() {
  if (hasServer) {
    const [today, streak, history] = await Promise.all([fetchToday(), request('GET', '/api/qna/streak'), request('GET', '/api/qna/history')])
    return { today, streak, history }
  }
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
  return fakeQnaHome()
}
