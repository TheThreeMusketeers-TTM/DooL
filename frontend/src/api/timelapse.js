import { todayKST } from '../utils/dday.js'
import { ApiError, hasServer, request } from './client.js'

// 타임랩스 클립 (DL-51 API). 서버 주소가 없으면 아래 가짜 상태로 동작한다.

const FAKE_DELAY_MS = 400

// 가짜 모드의 화면 상태. 개발 중에는 타임랩스에서 오른쪽 위 날짜를 누를 때마다 다음 상태로 바뀐다
// 둘 다 찍음 → 나만 → 짝꿍만 → 많이 찍음 (비슷한 시각은 묶임) → 오늘 없음 → 네트워크 오류
const FAKE_STATES = ['BOTH', 'ME', 'PARTNER', 'MANY', 'NONE', 'ERROR']
let fakeIndex = 0

export function nextFakeTimelapse() {
  fakeIndex = (fakeIndex + 1) % FAKE_STATES.length
}

// 가짜 모드의 지금 시각은 늘 22:40에서 시작한다. 아침에 봐도 하루치 클립이 다 보이게
const FAKE_NOW = '22:40'
// [찍은 시각, 내가 찍었는지, 길이(초)]
const FAKE_DAY = [
  ['07:05', true, 7],
  ['09:00', false, 10],
  ['13:10', false, 5.5],
  ['15:20', true, 8],
  ['21:00', true, 4.5],
  ['22:15', false, 7],
]
const FAKE_MANY = [
  ...FAKE_DAY,
  ['07:20', true, 3],
  ['09:12', true, 6],
  ['09:25', false, 9.5],
  ['12:30', true, 10],
  ['13:25', true, 4],
  ['18:00', false, 8],
  ['18:10', false, 8],
  ['18:30', false, 2.5],
  ['19:30', true, 6],
  ['22:30', true, 5],
].sort(([a], [b]) => a.localeCompare(b))
// 오늘보다 앞서 이번 주에 찍은 것
const FAKE_EARLIER = [
  ['10:00', true, 6],
  ['12:00', false, 9],
  ['19:00', false, 4],
  ['20:00', true, 10],
]

// 영상 파일이 없어서 videoUrl은 null이다. 재생 화면은 색 바탕으로 대신한다
const fakeClips = (rows, firstId) =>
  rows.map(([time, mine, seconds], i) => {
    const [hour, minute] = time.split(':').map(Number)
    return { id: firstId + i, mine, userId: mine ? 1 : 2, seconds, videoUrl: null, createdAt: `${todayKST()}T${time}:00`, minuteOfDay: hour * 60 + minute }
  })

function fakeTimelapse() {
  const state = FAKE_STATES[fakeIndex]
  if (state === 'ERROR') throw new ApiError('NETWORK')
  const rows = {
    BOTH: FAKE_DAY,
    ME: FAKE_DAY.filter(([, mine]) => mine),
    PARTNER: FAKE_DAY.filter(([, mine]) => !mine),
    MANY: FAKE_MANY,
    NONE: [],
  }[state]
  const clips = fakeClips(rows, 100)
  const weekClips = [...fakeClips(FAKE_EARLIER, 1), ...clips]
  const myCount = clips.filter((clip) => clip.mine).length
  return {
    today: { date: todayKST(), now: `${todayKST()}T${FAKE_NOW}:00`, myCount, partnerCount: clips.length - myCount, clips },
    week: { count: weekClips.length, totalSeconds: weekClips.reduce((sum, clip) => sum + clip.seconds, 0), clips: weekClips },
  }
}

/**
 * 타임랩스 메인에 필요한 것. 실패: NOT_COUPLED, NETWORK
 * @returns {Promise<{
 *   today: { date: string, now: string, myCount: number, partnerCount: number, clips: Clip[] },
 *   week: { count: number, totalSeconds: number, clips: Clip[] } | null,
 * }>} clips는 찍은 순서대로. 이번 주 클립만 못 받았으면 week가 null
 * Clip = { id, mine: boolean, userId, seconds, videoUrl: string|null, createdAt, minuteOfDay: 0~1439 }
 */
export async function fetchTimelapse() {
  if (hasServer) {
    const [today, week] = await Promise.all([request('GET', '/api/timelapse/clips/today'), request('GET', '/api/timelapse/clips/week').catch(() => null)])
    return { today, week }
  }
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
  return fakeTimelapse()
}
