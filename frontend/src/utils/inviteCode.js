// 초대 코드 입력. 서버가 만드는 코드는 영문 대문자·숫자 6자리다

export const CODE_LENGTH = 6

/** 붙여 넣은 글에서 코드만 골라낸다. 없으면 null. 예: '초대 코드: K7Q2D9' → 'K7Q2D9' */
function findCode(text) {
  const words = text.toUpperCase().split(/[^A-Z0-9]+/)
  return words.filter((word) => word.length === CODE_LENGTH).pop() ?? null
}

/**
 * 입력칸의 새 글자를 코드로 바꾼다. 소문자는 대문자로, 6자까지만.
 * @param {string} text 입력칸에 들어온 글자 전체
 * @param {string} prev 바로 앞의 코드
 */
export function readCode(text, prev) {
  // 한꺼번에 여러 글자가 들어오면 붙여 넣은 것이다. 앞에 적던 글자는 버리고 그 안의 코드를 쓴다
  const added = text.startsWith(prev) ? text.slice(prev.length) : text
  if (added.length >= CODE_LENGTH) {
    const found = findCode(added)
    if (found) return found
    // 코드가 없는 글이면 무시한다. 'K7Q 2D9'처럼 띄어 쓴 코드는 아래에서 붙인다
    if (/[^A-Za-z0-9\s-]/.test(added)) return prev
  }
  return text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH)
}
