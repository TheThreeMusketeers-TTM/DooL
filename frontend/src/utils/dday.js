// 디데이·기념일 날짜 계산. 날짜는 모두 'YYYY-MM-DD' 문자열, 한국 시간 기준.
// 사귄 날이 D+1, 100일은 사귄 날부터 99일 뒤다.

const DAY_MS = 24 * 60 * 60 * 1000
const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

// 'YYYY-MM-DD' → 1970-01-01부터 센 날 수
function toDayNumber(date) {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / DAY_MS
}

function fromDayNumber(n) {
  return new Date(n * DAY_MS).toISOString().slice(0, 10)
}

// 지금 한국 날짜
export function todayKST(now = Date.now()) {
  return new Date(now + KST_OFFSET_MS).toISOString().slice(0, 10)
}

// Date(기기 날짜 고르기 창 값) ↔ 'YYYY-MM-DD'. 고르기 창은 기기의 로컬 날짜로 다룬다.
export function fromLocalDate(value) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
}
export function toLocalDate(date) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// 사귄 날부터 오늘이 며칠째인지 (사귄 날 = 1)
export function ddayCount(startedOn, today = todayKST()) {
  return toDayNumber(today) - toDayNumber(startedOn) + 1
}

// N주년 날짜. 2월 29일에 사귀었으면 평년에는 2월 28일로 친다.
function yearAnniversary(startedOn, years) {
  const [y, m, d] = startedOn.split('-').map(Number)
  const last = new Date(Date.UTC(y + years, m, 0)).getUTCDate()
  return fromDayNumber(Date.UTC(y + years, m - 1, Math.min(d, last)) / DAY_MS)
}

/**
 * 기념일 목록. 100일 단위와 N주년을 날짜순으로 섞어서, 지난 것부터 yearsAhead년 뒤까지 돌려준다.
 * @returns {{ list: Anniversary[], nextIndex: number }}  nextIndex: 오늘 포함 가장 가까운 기념일의 위치
 * Anniversary = { key, label, date, daysLeft }  daysLeft: 0이면 오늘, 음수면 지난 날
 */
export function anniversaries(startedOn, today = todayKST(), yearsAhead = 10) {
  const start = toDayNumber(startedOn)
  const now = toDayNumber(today)
  const end = toDayNumber(yearAnniversary(today, yearsAhead))
  const list = []
  const make = (key, label, date) => ({ key, label, date, daysLeft: toDayNumber(date) - now })

  for (let n = 100; start + n - 1 <= end; n += 100) list.push(make(`d${n}`, `${n}일`, fromDayNumber(start + n - 1)))
  for (let y = 1; toDayNumber(yearAnniversary(startedOn, y)) <= end; y++) {
    list.push(make(`y${y}`, `${y}주년`, yearAnniversary(startedOn, y)))
  }
  list.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key))

  const next = list.findIndex((a) => a.daysLeft >= 0)
  return { list, nextIndex: next === -1 ? list.length : next }
}

// '2027.03.10 (수)'
export function formatDate(date, { weekday = true } = {}) {
  const text = date.replaceAll('-', '.')
  if (!weekday) return text
  return `${text} (${WEEKDAYS[new Date(toDayNumber(date) * DAY_MS).getUTCDay()]})`
}
