import { todayKST } from '../utils/dday.js'
import { addDays } from '../utils/studyTime.js'
import { ApiError, hasServer, request, upload } from './client.js'

// 1일 1문답 (DL-43~46 API). 서버 주소가 없으면 아래 가짜 상태로 동작한다.

const FAKE_DELAY_MS = 400
const FAKE_FAIL_TEXT = '오류'

/** 문답 콕 찌르기는 하루 3번까지 (서버 규칙) */
export const DAILY_POKES = 3
export const ANSWER_MAX = 500
export const REPLY_MAX = 120

// 가짜 모드의 화면 상태. 개발 중에는 기록 탭 오른쪽 위 날짜를 누를 때마다 다음 상태로 바뀐다
// 짝꿍만 답함 → 나만 → 둘 다 → 둘 다 (긴 대화) → 둘 다 (대화 없음) → 아무도 → 첫날 → 남은 질문 없음 → 네트워크 오류
// .env.local에 EXPO_PUBLIC_FAKE_QNA=PHOTO를 넣으면 오늘 질문이 사진 질문이 된다
// 짝꿍만 올림 → 나만 → 둘 다 → 둘 다 (긴 대화) → 둘 다 (대화 없음) → 아무도 → 아무도 (첫 업로드가 중간에 실패)
const FAKE_PHOTO = process.env.EXPO_PUBLIC_FAKE_QNA === 'PHOTO'
const FAKE_STATES = FAKE_PHOTO ? ['PARTNER', 'ME', 'BOTH', 'BOTH_LONG', 'BOTH_NO_TALK', 'NONE', 'UPLOAD_FAIL'] : ['PARTNER', 'ME', 'BOTH', 'BOTH_LONG', 'BOTH_NO_TALK', 'NONE', 'FIRST', 'EMPTY', 'ERROR']
let fakeIndex = 0

export const canChangeFakeQna = __DEV__ && !hasServer

export function nextFakeQna() {
  fakeIndex = (fakeIndex + 1) % FAKE_STATES.length
  fake = startFake()
}

const FAKE_TODAY = FAKE_PHOTO
  ? { category: 'PHOTO', type: 'PHOTO', content: '지금 눈앞에 보이는 풍경을 찍어 주세요' }
  : { category: 'VALUES', type: 'TEXT', content: '연인 사이에 꼭 지켜야 한다고 생각하는 약속은 뭐예요?' }
// 하늘색 그라데이션 그림 두 장 (12×16, 16×12). 늘려서 하늘 사진처럼 보여 준다
const FAKE_DAY_SKY = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAwAAAAQCAIAAACtAwlQAAAAYklEQVR42oXCvQpAUAAG0O/JbUabzWizMSgZKAODYqEMd1Hk5+oSQgwe4TsdaN5AQ/dHGkY40zAjScNKFhp2pmg4+UrDLTcaQbXTiJuDRipOGkV70aj7m4aYHhqdemnI/aN/VV3bMGv++bMAAAAASUVORK5CYII='
const FAKE_EVENING_SKY = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAMCAIAAADkharWAAAAUklEQVR42mPIStxMEmKoyNpAEmJoLV5HEmKYXLOaJMSwoHUFSYhhXd8ykhDD7umLSUIMJxcsJAkxXFs5jyTE8GTTbJIQw8fdM0lCDP+PTCMJAQB0B3CwcqeY2gAAAABJRU5ErkJggg=='
const FAKE_ITEMS = [
  { coupleQuestionId: 212, no: 212, category: 'MEMORY', type: 'TEXT', content: '처음 만난 날 상대의 첫인상은 어땠어요?', status: 'BOTH' },
  { coupleQuestionId: 211, no: 211, category: 'PHOTO', type: 'PHOTO', content: '오늘의 하늘을 찍어 주세요', status: 'BOTH' },
  { coupleQuestionId: 210, no: 210, category: 'MEMORY', type: 'TEXT', content: '상대가 해 준 말 중에 아직도 기억나는 말이 있어요?', status: 'BOTH' },
  { coupleQuestionId: 209, no: 209, category: 'VALUES', type: 'TEXT', content: '다투고 나서 화해할 때 어떻게 해 주면 마음이 풀려요?', status: 'BOTH' },
  { coupleQuestionId: 208, no: 208, category: 'DAILY', type: 'TEXT', content: '요즘 자주 듣는 노래는 뭐예요?', status: 'BOTH' },
  // 지난 문답 전체 목록을 내려 볼 수 있게 짧은 질문으로 채운다
  ...[
    ['PHOTO', '오늘 먹은 것 중에 제일 맛있었던 걸 보여 주세요'],
    ['MEMORY', '우리 첫 여행에서 제일 웃겼던 순간은 언제예요?'],
    ['DAILY', '주말에 같이 해 보고 싶은 건 뭐예요?'],
    ['VALUES', '나한테 제일 듣고 싶은 말은 뭐예요?'],
    ['DAILY', '자기 전에 제일 많이 하는 생각은 뭐예요?'],
    ['MEMORY', '받은 선물 중에 제일 기억에 남는 건 뭐예요?'],
    ['VALUES', '힘들 때 어떻게 해 주면 좋아요?'],
    ['DAILY', '오늘 하루를 색깔로 말하면 무슨 색이에요?'],
    ['MEMORY', '처음 손잡은 날을 기억해요?'],
    ['VALUES', '10년 뒤에 우리는 어떤 모습일까요?'],
  ].map(([category, content], i) => ({ coupleQuestionId: 207 - i, no: 207 - i, category, type: category === 'PHOTO' ? 'PHOTO' : 'TEXT', content, status: 'BOTH' })),
]

const FAKE_ME = { userId: 1, nickname: '민지' }
const FAKE_PARTNER = { userId: 2, nickname: '준호' }

// 지난 문답을 둘 다 답한 날이 며칠 전인지. 212번이 어제이고 4일 전은 놓친 날이다 (아래 fakeStreak과 같다)
const fakeDaysAgo = (no) => 213 - no + (no < 210 ? 1 : 0)

// 지난 문답의 답 [나, 짝꿍]. 없는 번호는 아래 기본 답을 쓴다
const FAKE_PAST_ANSWERS = {
  212: ['생각보다 말이 없어서 무서웠는데, 웃는 거 보고 바로 풀렸어', '목소리가 진짜 좋다고 생각했어. 지금도 그래'],
  210: ['네 속도대로 가도 된다고 해 준 말', '시험 망친 날 "그래도 너는 너야"라고 해 준 거'],
  209: ['먼저 안아 주면 바로 풀려', '잠깐 혼자 있을 시간을 주고, 그다음에 얘기해 주면 좋겠어'],
  208: ['네가 저번에 보내 준 노래만 계속 들어', '요즘은 조용한 피아노 곡'],
}
// 긴 대화를 채우는 말과, 가짜 짝꿍이 돌아가며 하는 답장
const FAKE_LONG_LINES = ['이 질문 좋다', '그치? 나 한참 고민했어', '나는 바로 생각났는데 ㅋㅋ', '우리 이건 진짜 지키자', '응, 까먹으면 서로 말해 주기', '다음에 만나면 더 자세히 얘기해 줘. 글로 쓰니까 하고 싶은 말이 다 안 담기는 것 같아']
const FAKE_ANSWERS_BACK = ['헤헤 좋아', '나도 그렇게 생각했어!', '이따 전화할까?', '역시 우리 잘 맞는다']
const FAKE_ANSWER_BACK_MS = 2000
const FAKE_DEFAULT_ANSWERS = ['나는 너랑 같이 있는 시간이 제일 좋아', '나도 그래. 다음에 만나면 더 얘기해 줄게']

// 서버와 같은 모양의 한국 시각 '2026-12-26T21:03:00'
const fakeTime = (minutesAgo = 0) => new Date(Date.now() + (9 * 60 - minutesAgo) * 60_000).toISOString().slice(0, 19)

let fakeId = 1000
function fakeAnswer(type, value, minutesAgo) {
  const at = fakeTime(minutesAgo)
  return { id: ++fakeId, ...fakeBody(type, value), createdAt: at, updatedAt: at, edited: false }
}
const fakeBody = (type, value) => (type === 'PHOTO' ? { content: null, photoUrl: value } : { content: value, photoUrl: null })

const fakeReply = (answer, user, content, minutesAgo) => ({ id: ++fakeId, answerId: answer.id, userId: user.userId, content, createdAt: fakeTime(minutesAgo) })

// 지금 상태에서 시작하는 가짜 서버 내용. 답을 쓰거나 콕 찌르면 여기에 남는다
function startFake() {
  const state = FAKE_STATES[fakeIndex]
  const no = state === 'FIRST' ? 1 : 213
  const both = state.startsWith('BOTH')
  const answers = {}
  const replies = {}
  for (const { no: id, type } of FAKE_ITEMS) {
    const [mine, theirs] = type === 'PHOTO' ? [FAKE_DAY_SKY, FAKE_EVENING_SKY] : (FAKE_PAST_ANSWERS[id] ?? FAKE_DEFAULT_ANSWERS)
    const ago = fakeDaysAgo(id) * 24 * 60
    answers[id] = { me: fakeAnswer(type, mine, ago), partner: fakeAnswer(type, theirs, ago + 47) }
  }
  const [mine, theirs] = FAKE_PHOTO
    ? [FAKE_DAY_SKY, FAKE_EVENING_SKY]
    : ['힘든 일이 있으면 숨기지 말고 바로 말해 주기', '아무리 바빠도 하루에 한 번은 목소리 듣기. 그게 제일 중요한 것 같아.']
  answers[no] = {
    me: state === 'ME' || both ? fakeAnswer(FAKE_TODAY.type, mine, 3) : null,
    partner: state === 'PARTNER' || both ? fakeAnswer(FAKE_TODAY.type, theirs, 25 * 60) : null,
  }
  const { me, partner } = answers[no]
  if (state === 'BOTH') {
    replies[partner.id] = [
      fakeReply(partner, FAKE_ME, '오늘부터 전화 더 자주 할게 ㅎㅎ', 24 * 60),
      fakeReply(partner, FAKE_PARTNER, '좋아! 자기 전에 하면 딱 좋겠다', 24 * 60 - 3),
      fakeReply(partner, FAKE_ME, '바쁜 날에는 짧게라도 꼭 할게', 2),
      fakeReply(partner, FAKE_PARTNER, '약속한 거다?', 1),
    ]
    replies[me.id] = [fakeReply(me, FAKE_PARTNER, '알겠어, 나도 바로 말할게', 1)]
  }
  if (state === 'BOTH_LONG') {
    const count = 45
    replies[partner.id] = Array.from({ length: count }, (_, i) =>
      fakeReply(partner, i % 2 ? FAKE_ME : FAKE_PARTNER, FAKE_LONG_LINES[i % FAKE_LONG_LINES.length], (count - i) * 30),
    )
  }
  return { state, no, answers, replies, pokesLeft: DAILY_POKES, uploadFails: state === 'UPLOAD_FAIL' }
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
    ...FAKE_TODAY,
    me: { ...FAKE_ME, answered: Boolean(me) },
    partner: { ...FAKE_PARTNER, answered: Boolean(partner) },
    remainingPokesToday: pokesLeft,
  }
  // 서버처럼 한 명이라도 답한 오늘 질문은 지난 문답 맨 위에도 들어 있다
  const past = first ? [] : FAKE_ITEMS.map((it) => ({ ...it, bothAnsweredOn: addDays(todayKST(), -fakeDaysAgo(it.no)) }))
  const status = both ? 'BOTH' : me ? 'ME_ONLY' : 'PARTNER_ONLY'
  const items = me || partner ? [{ coupleQuestionId: no, no, ...FAKE_TODAY, status, bothAnsweredOn: both ? todayKST() : null }, ...past] : past
  return {
    today: state === 'EMPTY' ? null : today,
    streak: fakeStreak(first, both),
    history: { answeredTogetherCount: (first ? 0 : 212) + (both ? 1 : 0), items },
  }
}

const fakeWait = () => new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))

function fakeDetail(id) {
  const item = FAKE_ITEMS.find((it) => it.coupleQuestionId === id) ?? { no: id, ...FAKE_TODAY }
  const { me, partner } = fake.answers[id]
  const bothAnswered = Boolean(me && partner)
  return {
    coupleQuestionId: id,
    no: item.no,
    date: item.no === fake.no ? todayKST() : addDays(todayKST(), -fakeDaysAgo(item.no)),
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

// 짝꿍이 아직 캐릭터를 만들지 않았으면 닉네임이 null로 온다
const withPartnerName = (question) => ({ ...question, partner: { ...question.partner, nickname: question.partner.nickname ?? '짝꿍' } })

/** 오늘의 질문. 준비된 질문을 다 썼으면 null */
export async function fetchToday() {
  if (!hasServer) return fakeQnaHome().today
  try {
    return withPartnerName(await request('GET', '/api/qna/today'))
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

/** 지난 문답 전체 (fetchQnaHome의 history와 같은 모양). 서버가 한 번에 다 준다. 실패: NETWORK */
export async function fetchHistory() {
  if (hasServer) return request('GET', '/api/qna/history')
  await fakeWait()
  return fakeQnaHome().history
}

// 답 상태에 따라 화면에 더 필요한 것(남은 콕 수, 대화)을 붙인다. 못 받아도 답은 보여 줘야 하므로 실패하면 null로 둔다
async function withExtras(question) {
  const detail = withPartnerName(question)
  if (detail.bothAnswered) {
    const answerIds = [detail.me.answer.id, detail.partner.answer.id]
    return { ...detail, remainingPokes: null, answerIds, talk: await fetchTalk(answerIds).catch(() => null) }
  }
  const today = detail.me.answered ? await fetchToday().catch(() => null) : null
  return { ...detail, remainingPokes: today?.remainingPokesToday ?? null, answerIds: null, talk: null }
}

/**
 * 질문 하나와 두 사람의 답. 짝꿍 답 내용은 둘 다 답했을 때만 들어 있다. 실패: COUPLE_QUESTION_NOT_FOUND, NETWORK
 * @returns {Promise<{
 *   coupleQuestionId, no, date: string, category, type: 'TEXT'|'PHOTO', content, bothAnswered: boolean,
 *   me: { userId, nickname, answered, answer: { id, content, photoUrl, createdAt, edited } | null }, partner: 같은 모양,
 *   remainingPokes: number | null,
 *   answerIds: [number, number] | null,
 *   talk: { id, answerId, userId, content, createdAt }[] | null,
 * }>} remainingPokes는 나만 답했을 때 오늘 더 찌를 수 있는 수, talk은 둘 다 답한 질문의 대화 하나(오래된 것부터). 못 받았으면 null
 */
export async function fetchQuestion(coupleQuestionId) {
  if (hasServer) return withExtras(await request('GET', `/api/qna/questions/${coupleQuestionId}`))
  await fakeWait()
  return withExtras(fakeDetail(coupleQuestionId))
}

// 서버는 글 질문이면 content만, 사진 질문이면 photoUrl만 받는다
const answerBody = (type, value) => (type === 'PHOTO' ? { photoUrl: value } : { content: value })

/**
 * 내 답 쓰기. fetchQuestion과 같은 모양을 돌려준다. 실패: ALREADY_ANSWERED, INVALID_IMAGE_URL, NETWORK
 * @param {{ coupleQuestionId: number, type: 'TEXT'|'PHOTO' }} question
 * @param {string} value 글, 또는 uploadPhoto가 돌려준 사진 주소
 */
export async function writeAnswer({ coupleQuestionId, type }, value) {
  if (hasServer) return withExtras(await request('POST', `/api/qna/questions/${coupleQuestionId}/answers`, answerBody(type, value)))
  await fakeWait()
  fakeSave(value)
  fake.answers[coupleQuestionId].me = fakeAnswer(type, value)
  return withExtras(fakeDetail(coupleQuestionId))
}

/** 내 답 고치기. 언제든 된다. question과 value, 돌려주는 모양은 writeAnswer와 같다 */
export async function editAnswer({ coupleQuestionId, type }, answerId, value) {
  if (hasServer) return withExtras(await request('PATCH', `/api/qna/answers/${answerId}`, answerBody(type, value)))
  await fakeWait()
  fakeSave(value)
  const side = fake.answers[coupleQuestionId]
  side.me = { ...side.me, ...fakeBody(type, value), updatedAt: fakeTime(), edited: true }
  return withExtras(fakeDetail(coupleQuestionId))
}

/**
 * 사진 올리기. 답으로 저장하려면 돌려받은 주소를 writeAnswer · editAnswer에 넣는다.
 * 실패: FILE_TOO_LARGE, UNSUPPORTED_FILE_TYPE, FILE_UPLOAD_FAILED, NETWORK, CANCELED
 * @param {string} uri 폰에 있는 JPEG 주소
 * @param {{ onProgress?: (ratio: number) => void, signal?: AbortSignal }} [options]
 * @returns {Promise<string>} 서버의 사진 주소
 */
export async function uploadPhoto(uri, options) {
  if (hasServer) return (await upload('/api/files/images', { uri, name: 'photo.jpg', type: 'image/jpeg' }, options)).url
  return fakeUpload(uri, options)
}

// 느린 인터넷처럼 3초쯤 걸린다. UPLOAD_FAIL 상태의 첫 업로드는 60%쯤에서 실패한다
async function fakeUpload(uri, { onProgress, signal } = {}) {
  for (let step = 1; step <= 10; step += 1) {
    await new Promise((resolve) => setTimeout(resolve, 300))
    if (signal?.aborted) throw new ApiError('CANCELED')
    onProgress?.(step / 10)
    if (step === 6 && fake.uploadFails) {
      fake.uploadFails = false
      throw new ApiError('NETWORK')
    }
  }
  return uri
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

// 서버의 답글은 답마다 따로 달린다. 화면에서는 두 답의 답글을 합쳐 대화 하나로 보여 준다

/**
 * 질문 하나의 대화. 두 답에 달린 답글을 합쳐 오래된 것부터. 한쪽이라도 못 받으면 실패한다
 * @param {[number, number]} answerIds 두 답의 id (fetchQuestion의 answerIds)
 */
export async function fetchTalk(answerIds) {
  const lists = hasServer ? await Promise.all(answerIds.map((id) => request('GET', `/api/qna/answers/${id}/replies`))) : answerIds.map((id) => fake.replies[id] ?? [])
  return lists.flat().sort((a, b) => a.id - b.id)
}

/** 대화에 한마디 보내기. 둘 다 답한 뒤에만 된다. 누가 보내든 두 답 중 먼저 쓴 답(id가 작은 쪽)에 저장한다 */
export async function writeTalk(answerIds, content) {
  const answerId = Math.min(...answerIds)
  if (hasServer) return request('POST', `/api/qna/answers/${answerId}/replies`, { content })
  await fakeWait()
  fakeSave(content)
  const { replies } = fake
  const add = (user, text) => {
    const reply = fakeReply({ id: answerId }, user, text)
    replies[answerId] = [...(replies[answerId] ?? []), reply]
    return reply
  }
  // 주고받는 느낌을 볼 수 있게 가짜 짝꿍이 조금 뒤 답장한다 (화면에는 다음 새로 받기 때 나온다)
  setTimeout(() => add(FAKE_PARTNER, FAKE_ANSWERS_BACK[replies[answerId].length % FAKE_ANSWERS_BACK.length]), FAKE_ANSWER_BACK_MS)
  return add(FAKE_ME, content)
}
