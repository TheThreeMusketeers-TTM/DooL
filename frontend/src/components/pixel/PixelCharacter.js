import { LAYER_ORDER, SPRITE_HEIGHT, SPRITE_WIDTH, visibleParts } from '../../pixel/palette.js'
import { buildNumericSwapTable, resolveColors } from '../../pixel/compose.js'
import { CHARACTER_SPRITES } from '../../pixel/sprites.js'
import { useComposedImage } from '../../pixel/useComposedImage.js'
import PixelCanvas from './PixelCanvas.js'

const warned = new Set()
function warnOnce(message) {
  if (__DEV__ && !warned.has(message)) {
    warned.add(message)
    console.warn(message)
  }
}

/**
 * 캐릭터 레이어를 겹치고 기준색을 사용자 색으로 바꿔 그린다.
 *
 * @param {object} props.parts  레이어별 아이템 키. 예: { body: 'FEMALE', hair: 'BOB', outfit: 'TEE_FEMALE' }
 *                              없는 레이어는 빼거나 null로 둔다. 원피스(DRESS_)를 입으면 하의는 그리지 않는다.
 * @param {object} props.colors 사용자 색. { skinColor, hairColor, outfitColor } ('#RRGGBB'), 빠진 값은 기본색
 * @param {number} props.scale  배율. 1이면 24×32 크기. 정수를 쓰면 픽셀 크기가 고르게 나온다
 * @param {object} props.style  바깥 View 스타일 (선택)
 */
export default function PixelCharacter({ parts = {}, colors, scale = 1, style }) {
  const resolved = resolveColors(colors)

  const shown = visibleParts(parts)
  const sources = []
  const keyParts = []
  for (const layer of LAYER_ORDER) {
    const item = shown[layer]
    if (!item) continue
    const source = CHARACTER_SPRITES[layer]?.[item]
    if (!source) {
      warnOnce(`[PixelCharacter] 없는 아이템입니다: ${layer}/${item}`)
      continue
    }
    sources.push(source)
    keyParts.push(`${layer}:${item}`)
  }

  const colorKey = Object.values(resolved).join(',')
  const key = `character|${keyParts.join('|')}|${colorKey}`
  const image = useComposedImage(key, sources, SPRITE_WIDTH, SPRITE_HEIGHT, () => buildNumericSwapTable(resolved))

  return <PixelCanvas image={image} width={SPRITE_WIDTH} height={SPRITE_HEIGHT} scale={scale} style={style} />
}
