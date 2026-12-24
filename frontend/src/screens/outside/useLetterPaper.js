import { useRef } from 'react'
import { stretchLetter } from '../../pixel/letterPaper.js'
import { LETTER_SPRITES } from '../../pixel/sprites.js'
import { usePixelImage } from '../../pixel/useComposedImage.js'

/** lines줄짜리 편지지 그림. 줄 수가 바뀌어 새로 만드는 동안에는 앞 그림을 돌려줘서 종이가 깜빡이지 않는다 */
export default function useLetterPaper(key, lines) {
  const next = usePixelImage(`letter|${key}|${lines}`, [LETTER_SPRITES[key].source], ([art]) => stretchLetter(art, lines, true))
  const last = useRef(null)
  if (next) last.current = next
  return last.current
}
