// 공부 시간 표시. 모두 초 단위를 받는다

// '1:24:10'
export function clock(seconds) {
  const s = Math.max(0, Math.floor(seconds))
  const two = (n) => String(n).padStart(2, '0')
  return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`
}

// '9H 47M'
export function hoursMinutes(seconds) {
  const m = Math.floor(Math.max(0, seconds) / 60)
  return `${Math.floor(m / 60)}H ${String(m % 60).padStart(2, '0')}M`
}

// 이름 뒤의 '은/는'. 한글이 아니면 '는'
export function withTopic(name) {
  const code = name.charCodeAt(name.length - 1) - 0xac00
  const closed = code >= 0 && code <= 11171 && code % 28 !== 0
  return `${name}${closed ? '은' : '는'}`
}

// 'YYYY-MM-DD'에서 days일 뒤
export function addDays(date, days) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

export const WEEK_DAYS = ['월', '화', '수', '목', '금', '토', '일']

// 받아 온 뒤 흐른 시간을 더한 값. 공부 중이 아니면 그대로
export function liveSeconds(member, fetchedAt, now) {
  const passed = member.studying ? Math.max(0, Math.floor((now - fetchedAt) / 1000)) : 0
  return { session: member.sessionSeconds + passed, today: member.todaySeconds + passed }
}
