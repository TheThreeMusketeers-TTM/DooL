import { PET_HEIGHT, PET_WIDTH } from '../../pixel/palette.js'
import { petSprite } from '../../pixel/petStages.js'
import { useComposedImage } from '../../pixel/useComposedImage.js'
import PixelCanvas from './PixelCanvas.js'

/**
 * 펫(20×20)을 그린다. 펫은 색을 바꾸지 않고 PNG 색 그대로 그린다.
 *
 * @param {string} props.pet   펫 키. 예: 'PENG', 'HAM', 'OTTER', 'REDPANDA', 'HEDGEHOG', 'CAPY'
 * @param {number} props.level 성장 단계(1 알 ~ 5 성체). 없으면 성체. 단계 그림이 없는 펫은 기본 그림
 * @param {number} props.scale 배율. 1이면 20×20 크기
 * @param {object} props.style 바깥 View 스타일 (선택)
 */
const warned = new Set()

export default function PixelPet({ pet, level = 5, scale = 1, style }) {
  const source = petSprite(pet, level)
  if (!source && __DEV__ && !warned.has(pet)) {
    warned.add(pet)
    console.warn(`[PixelPet] 없는 펫입니다: ${pet}`)
  }

  const image = useComposedImage(`pet|${pet}|${level}`, source ? [source] : [], PET_WIDTH, PET_HEIGHT, () => null)

  return <PixelCanvas image={source ? image : null} width={PET_WIDTH} height={PET_HEIGHT} scale={scale} style={style} />
}
