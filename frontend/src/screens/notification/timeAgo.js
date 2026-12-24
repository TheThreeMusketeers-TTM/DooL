// '2026-12-10T09:00:00' → '방금' / '5분 전' / '3시간 전' / '어제' / '12월 10일'
export function timeAgo(time, now = new Date()) {
  const then = new Date(time.slice(0, 19)) // 서버의 소수 초 6자리는 못 읽는 기기가 있다
  const minutes = Math.floor((now - then) / 60000)
  if (minutes < 1) return '방금'
  if (minutes < 60) return `${minutes}분 전`
  const day = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const days = Math.round((day(now) - day(then)) / 86400000)
  if (days === 0) return `${Math.floor(minutes / 60)}시간 전`
  if (days === 1) return '어제'
  return `${then.getMonth() + 1}월 ${then.getDate()}일`
}
