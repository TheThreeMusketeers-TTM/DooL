import { todayKST } from '../utils/dday.js'
import { ApiError, hasServer, request, upload } from './client.js'

// 타임랩스 클립 (DL-51 API). 서버 주소가 없으면 아래 가짜 상태로 동작한다.

const FAKE_DELAY_MS = 400

// 가짜 모드의 화면 상태. 개발 중에는 타임랩스에서 오른쪽 위 날짜를 누를 때마다 다음 상태로 바뀐다
// 둘 다 찍음 → 나만 → 짝꿍만 → 많이 찍음 (비슷한 시각은 묶임) → 오늘 없음 → 올리기와 주간 영상 만들기가 한 번 실패 → 이번 주도 없음 → 네트워크 오류
const FAKE_STATES = ['BOTH', 'ME', 'PARTNER', 'MANY', 'NONE', 'UPLOAD_FAIL', 'EMPTY_WEEK', 'ERROR']
let fakeIndex = 0
let fakeUploadFails = false // UPLOAD_FAIL 상태의 첫 업로드만 실패한다
let fakeMakeFails = false // UPLOAD_FAIL 상태의 첫 만들기만 실패한다
let fakeAdded = [] // 가짜 모드에서 올린 클립. 상태를 바꾸면 비운다

export function nextFakeTimelapse() {
  fakeIndex = (fakeIndex + 1) % FAKE_STATES.length
  fakeUploadFails = FAKE_STATES[fakeIndex] === 'UPLOAD_FAIL'
  fakeMakeFails = fakeUploadFails
  fakeAdded = []
}

// 가짜 모드의 지금 시각은 늘 23:30에서 시작한다. 아침에 봐도 하루치 클립이 다 보이고, 새로 올린 클립이 다른 클립과 묶이지 않게
const FAKE_NOW = '23:30'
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
const fakeClips = (rows, firstId, dateOf = () => todayKST()) =>
  rows.map(([time, mine, seconds], i) => {
    const [hour, minute] = time.split(':').map(Number)
    return { id: firstId + i, mine, userId: mine ? 1 : 2, seconds, videoUrl: null, createdAt: `${dateOf(i)}T${time}:00`, minuteOfDay: hour * 60 + minute }
  })

const DAY_MS = 24 * 60 * 60 * 1000
const addDays = (date, days) => new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10)

function fakeTimelapse() {
  const state = FAKE_STATES[fakeIndex]
  if (state === 'ERROR') throw new ApiError('NETWORK')
  const rows = {
    BOTH: FAKE_DAY,
    ME: FAKE_DAY.filter(([, mine]) => mine),
    PARTNER: FAKE_DAY.filter(([, mine]) => !mine),
    MANY: FAKE_MANY,
    NONE: [],
    EMPTY_WEEK: [],
    UPLOAD_FAIL: FAKE_DAY,
  }[state]
  const clips = [...fakeClips(rows, 100), ...fakeAdded]
  const today = todayKST()
  const weekday = (new Date(today).getUTCDay() + 6) % 7 // 월요일이 0
  const monday = addDays(today, -weekday)
  // 월요일부터 어제까지 하루에 하나씩. 오늘이 월요일이면 모두 오늘로 둔다
  const earlierDate = (i) => addDays(monday, Math.max(0, Math.min(i, weekday - 1)))
  const earlier = state === 'EMPTY_WEEK' ? [] : fakeClips(FAKE_EARLIER, 1, earlierDate)
  const weekClips = [...earlier, ...clips]
  const myCount = clips.filter((clip) => clip.mine).length
  return {
    today: { date: today, now: `${today}T${FAKE_NOW}:00`, myCount, partnerCount: clips.length - myCount, clips },
    week: { startDate: monday, endDate: addDays(monday, 6), count: weekClips.length, totalSeconds: weekClips.reduce((sum, clip) => sum + clip.seconds, 0), clips: weekClips },
  }
}

/**
 * 타임랩스 메인에 필요한 것. 실패: NOT_COUPLED, NETWORK
 * @returns {Promise<{
 *   today: { date: string, now: string, myCount: number, partnerCount: number, clips: Clip[] },
 *   week: { startDate: string, endDate: string, count: number, totalSeconds: number, clips: Clip[] } | null,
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

/**
 * 영상 올리기. 돌려받은 주소를 saveClip에 넣어야 시계판에 나온다.
 * 실패: FILE_TOO_LARGE, UNSUPPORTED_FILE_TYPE, FILE_UPLOAD_FAILED, NETWORK, CANCELED
 * @param {string} uri 폰에 있는 영상 주소 (아이폰 촬영은 .mov, 나머지는 .mp4)
 * @param {{ onProgress?: (ratio: number) => void, signal?: AbortSignal }} [options]
 * @returns {Promise<string>} 서버의 영상 주소
 */
export async function uploadVideo(uri, options) {
  if (!hasServer) return fakeUpload(uri, options)
  const file = /\.mov$/i.test(uri) ? { uri, name: 'clip.mov', type: 'video/quicktime' } : { uri, name: 'clip.mp4', type: 'video/mp4' }
  return (await upload('/api/files/videos', file, options)).url
}

// 느린 인터넷처럼 3초쯤 걸린다
async function fakeUpload(uri, { onProgress, signal } = {}) {
  for (let step = 1; step <= 10; step += 1) {
    await new Promise((resolve) => setTimeout(resolve, 300))
    if (signal?.aborted) throw new ApiError('CANCELED')
    onProgress?.(step / 10)
    if (step === 6 && fakeUploadFails) {
      fakeUploadFails = false
      throw new ApiError('NETWORK')
    }
  }
  return uri
}

/**
 * 올린 영상을 오늘 클립으로 저장. 실패: INVALID_VIDEO_URL, INVALID_CLIP_SECONDS, NOT_COUPLED, NETWORK
 * @param {string} videoUrl uploadVideo가 돌려준 주소
 * @param {number} seconds 0 초과 10 이하
 * @returns {Promise<Clip>}
 */
export async function saveClip(videoUrl, seconds) {
  if (hasServer) return request('POST', '/api/timelapse/clips', { videoUrl, seconds })
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
  const [clip] = fakeClips([[FAKE_NOW, true, seconds]], 200 + fakeAdded.length)
  fakeAdded = [...fakeAdded, { ...clip, videoUrl }]
  return fakeAdded.at(-1)
}

/** 이 영상으로 이미 저장된 오늘 클립. 저장은 됐는데 응답만 못 받았는지 확인할 때 쓴다. 없으면 undefined */
export async function findClip(videoUrl) {
  const clips = hasServer ? (await request('GET', '/api/timelapse/clips/today')).clips : fakeAdded
  return clips.find((clip) => clip.videoUrl === videoUrl)
}

/**
 * 이번 주 클립을 영상 하나로 만들기 시작한다. 새 클립이 없으면 만들어 둔 것을 바로 준다.
 * 실패: NO_WEEKLY_CLIPS, VIDEO_MAKER_UNAVAILABLE, NOT_COUPLED, NETWORK
 * @returns {Promise<{ videoId: string, status: 'MAKING'|'READY'|'FAILED', url: string|null }>} url은 READY일 때만
 */
export async function makeWeeklyVideo() {
  if (hasServer) return request('POST', '/api/timelapse/weekly-video')
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
  return { videoId: 'fake', status: 'MAKING', url: null }
}

/** 만들기가 끝났는지 확인한다. 돌려주는 값은 makeWeeklyVideo와 같다 */
export async function fetchWeeklyVideo(videoId) {
  if (hasServer) return request('GET', `/api/timelapse/weekly-video/${videoId}`)
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
  const status = fakeMakeFails ? 'FAILED' : 'READY'
  fakeMakeFails = false
  return { videoId, status, url: null }
}
