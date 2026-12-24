// '2026-12-10T00:00:00' → '12월 10일'
export function monthDay(time) {
  const [, month, day] = time.slice(0, 10).split('-').map(Number)
  return `${month}월 ${day}일`
}

// 받침 있는 이름 뒤에는 '이'를 붙인다. subject: '준호가' / '지민이'
const closed = (name) => {
  const code = name.charCodeAt(name.length - 1) - 0xac00
  return code >= 0 && code <= 11171 && code % 28 !== 0
}
export const subject = (name) => `${name}${closed(name) ? '이' : '가'}`
export const signature = (name) => `${name}${closed(name) ? '이가' : '가'}`
