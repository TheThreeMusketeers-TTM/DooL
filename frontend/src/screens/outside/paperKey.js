import { LETTER_SPRITES } from '../../pixel/sprites.js'

// 서버의 편지지 코드('letter-heart') → 그림 키('HEART'). 없거나 모르는 코드는 기본 편지지
export const paperKey = (code) => {
  const key = code?.split('-')[1]?.toUpperCase()
  return LETTER_SPRITES[key] ? key : 'BASIC'
}
