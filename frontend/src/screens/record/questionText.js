import { todayKST } from '../../utils/dday.js'

export const CATEGORY_LABELS = { VALUES: '가치관', MEMORY: '추억', DAILY: '일상', PHOTO: '사진' }

// 문답 쓰기의 "첫 문장 추천받기". 카테고리마다 정해 둔 문장이고, 고르면 이어서 쓴다
export const FIRST_LINES = {
  VALUES: ['나한테 제일 중요한 건', '예전에는 몰랐는데', '우리 둘이라면'],
  MEMORY: ['아직도 기억나는 건', '말은 안 했는데 사실', '그날 네가 와 줘서'],
  DAILY: ['요즘 나는', '오늘 문득 든 생각인데', '별거 아니지만'],
}

// 받침이 있는 한글로 끝나는지
function endsWithBatchim(name) {
  const code = name.charCodeAt(name.length - 1) - 0xac00
  return code >= 0 && code <= 11171 && code % 28 !== 0
}

/** 이름 뒤의 '을/를'. 한글이 아니면 '를' */
export const withObject = (name) => `${name}${endsWithBatchim(name) ? '을' : '를'}`

/** 이름 뒤의 '은/는'. 한글이 아니면 '는' */
export const withTopic = (name) => `${name}${endsWithBatchim(name) ? '은' : '는'}`

/**
 * 답을 쓴 시각. '방금' / '5분 전' / '14:20' / '어제 22:03' / '12.3 09:10' / '2025.12.3'
 * @param {string} time 서버의 한국 시각 '2026-12-26T21:03:00' (시간대 표시 없음)
 */
export function answerTime(time, now = Date.now()) {
  const minutes = Math.floor((now - Date.parse(`${time.slice(0, 16)}:00+09:00`)) / 60_000)
  if (minutes < 1) return '방금'
  if (minutes < 60) return `${minutes}분 전`
  const date = time.slice(0, 10)
  const clock = time.slice(11, 16)
  if (date === todayKST(now)) return clock
  if (date === todayKST(now - 24 * 60 * 60_000)) return `어제 ${clock}`
  const [year, month, day] = date.split('-').map(Number)
  return date.slice(0, 4) === todayKST(now).slice(0, 4) ? `${month}.${day} ${clock}` : `${year}.${month}.${day}`
}
