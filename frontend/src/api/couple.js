import { hasServer, request } from './client.js'
import { ApiError } from './client.js'

// 커플 정보 저장. 서버 주소가 없으면 서버에 보내지 않고 성공한 것처럼 돌려준다.
// 화면은 실패하면 throw된 오류로 안내 문구를 띄운다.

const FAKE_DELAY_MS = 400

export const DDAY_TITLE_MAX = 20

/**
 * 디데이 수정. 바뀐 값만 넘긴다.
 * @param {{ startedOn?: string, ddayTitle?: string|null }} changes
 *   startedOn: 사귄 날 'YYYY-MM-DD'
 *   ddayTitle: 디데이 이름(자유 형식). null이면 기본 이름('내 이름 ♥ 상대 이름')을 쓴다
 * @returns {Promise<{ startedOn?: string, ddayTitle?: string|null }>} 저장된 값
 */
export async function updateDday(changes) {
  if (hasServer) {
    const { startedOn, ddayTitle } = changes
    // 서버는 보내지 않은 값(null)을 그대로 두고, 빈 문자열이면 이름을 지운다
    const saved = await request('PATCH', '/api/couples/me', {
      ...(startedOn && { startDate: startedOn }),
      ...(ddayTitle !== undefined && { ddayTitle: ddayTitle ?? '' }),
    })
    return { startedOn: saved.startDate, ddayTitle: saved.ddayTitle }
  }
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
  return { ...changes }
}

/**
 * 연결 전 사귄 날 저장 (온보딩 사귄 날짜 화면). 커플로 연결되면 서버가 두 사람 날짜를 합친다.
 * 실패: START_DATE_IN_FUTURE, ALREADY_COUPLED, NETWORK
 * @param {string} startedOn 'YYYY-MM-DD'
 * @returns {Promise<string>} 저장된 날짜
 */
export async function saveStartDate(startedOn) {
  if (hasServer) return (await request('PUT', '/api/couples/start-date', { startDate: startedOn })).startDate
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
  return startedOn
}

// --- 커플 연결 (온보딩, DL-40) ---
// 가짜 모드: 아래 코드를 넣으면 그 오류가 나고, 다른 6자리는 모두 연결된다. 연결 대기 화면에서는 5초쯤 뒤 연결된다.
const FAKE_CODE = 'K7Q2D9'
const FAKE_CODE_SECONDS = 23 * 3600 + 41 * 60 + 8
const FAKE_CONNECT_MS = 3000 // 3초마다 확인하므로 화면에서는 3~6초 뒤에 연결된다
const FAKE_CODE_ERRORS = {
  [FAKE_CODE]: 'CANNOT_CONNECT_SELF',
  NOCODE: 'INVITE_CODE_NOT_FOUND',
  EXPIRE: 'INVITE_CODE_EXPIRED',
  USEDUP: 'INVITE_CODE_ALREADY_USED',
  PAIRED: 'PARTNER_ALREADY_COUPLED',
  NOWIFI: 'NETWORK',
}
let fakeWaitingSince = null

/**
 * 내 초대 코드. 아직 쓸 수 있는 코드가 있으면 그대로, 없으면 새로 만들어 준다.
 * 실패: ALREADY_COUPLED, NETWORK
 * @returns {Promise<{ code: string, remainingSeconds: number }>}
 */
export async function getInviteCode() {
  if (hasServer) return request('POST', '/api/couples/invite-code')
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
  return { code: FAKE_CODE, remainingSeconds: FAKE_CODE_SECONDS }
}

/**
 * 짝꿍 코드로 연결한다.
 * 실패: INVITE_CODE_NOT_FOUND, INVITE_CODE_EXPIRED, INVITE_CODE_ALREADY_USED, CANNOT_CONNECT_SELF,
 *       PARTNER_ALREADY_COUPLED, ALREADY_COUPLED(내가 이미 연결됨), NETWORK
 * @param {string} code 6자리
 */
export async function connectCouple(code) {
  if (hasServer) {
    await request('POST', '/api/couples/connect', { code })
    return
  }
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
  if (FAKE_CODE_ERRORS[code]) throw new ApiError(FAKE_CODE_ERRORS[code])
}

/**
 * 짝꿍과 연결됐는지 확인한다. 커플 연결·연결 대기 화면이 몇 초마다 부른다.
 * @param {boolean} waiting 연결 대기 화면인지 (가짜 모드에서만 쓴다)
 * @returns {Promise<boolean>}
 */
export async function isCoupleConnected(waiting) {
  if (hasServer) return (await request('GET', '/api/couples/me')).connected
  fakeWaitingSince = waiting ? (fakeWaitingSince ?? Date.now()) : null
  return waiting && Date.now() - fakeWaitingSince >= FAKE_CONNECT_MS
}
