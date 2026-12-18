import { View } from 'react-native'
import { HEAD_REGION, SPRITE_HEIGHT, SPRITE_WIDTH } from '../../pixel/palette.js'
import { alphaBounds, buildNumericSwapTable, composeLayers, cropPixels, resolveColors, unionRect } from '../../pixel/compose.js'
import { CHARACTER_SPRITES } from '../../pixel/sprites.js'
import { usePixelImage } from '../../pixel/useComposedImage.js'
import { FittedImage } from './PixelSprite.js'

/**
 * 캐릭터 아이템 하나만 잘라서 그린다 (상점 · 꾸미기 아이템 칸).
 * 헤어는 얼굴과 같이 머리 부분만, 옷·신발·액세서리는 그 아이템 그림만 보이게 잘라 size×size 칸에 맞춘다.
 * @param {string} props.layer  'hair' | 'outfit' | 'bottom' | 'shoes' | 'accessory' | 'body'
 * @param {string} props.item   아이템 키
 * @param {string} props.body   헤어를 얹을 몸 ('FEMALE' | 'MALE')
 * @param {object} props.colors 사용자 색 (없으면 기본색)
 * @param {number} props.size   칸 크기(dp)
 */
export default function PixelPart({ layer, item, body = 'FEMALE', colors, size }) {
  const head = layer === 'hair'
  const resolved = resolveColors(colors)
  const sources = [head && CHARACTER_SPRITES.body[body], CHARACTER_SPRITES[layer]?.[item]].filter(Boolean)
  const ready = !!CHARACTER_SPRITES[layer]?.[item]
  const key = `part|${layer}|${item}|${head ? body : ''}|${Object.values(resolved).join(',')}`

  const image = usePixelImage(key, ready ? sources : [], (layers) => {
    const data = composeLayers(layers, SPRITE_WIDTH, SPRITE_HEIGHT, buildNumericSwapTable(resolved))
    const own = alphaBounds(layers[layers.length - 1].data, SPRITE_WIDTH, SPRITE_HEIGHT)
    // 헤어는 머리카락 범위에 얼굴(머리 영역)까지 넣어서 자른다
    const rect = head ? unionRect(own, HEAD_REGION) : own ?? { x: 0, y: 0, w: SPRITE_WIDTH, h: SPRITE_HEIGHT }
    return cropPixels(data, SPRITE_WIDTH, rect)
  })

  if (!ready) return <View style={{ width: size, height: size }} />
  return <FittedImage image={image} size={size} />
}
