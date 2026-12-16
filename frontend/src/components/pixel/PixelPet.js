import { PET_HEIGHT, PET_WIDTH } from '../../pixel/palette.js'
import { PET_SPRITES } from '../../pixel/sprites.js'
import { useComposedImage } from '../../pixel/useComposedImage.js'
import PixelCanvas from './PixelCanvas.js'

/**
 * 펫(20×20)을 그린다. 펫은 색을 바꾸지 않고 PNG 색 그대로 그린다.
 *
 * @param {string} props.pet   펫 키. 예: 'PENG', 'HAM', 'OTTER', 'REDPANDA', 'HEDGEHOG', 'CAPY'
 * @param {number} props.scale 배율. 1이면 20×20 크기
 * @param {object} props.style 바깥 View 스타일 (선택)
 */
const warned = new Set()

export default function PixelPet({ pet, scale = 1, style }) {
  const source = PET_SPRITES[pet]
  if (!source && __DEV__ && !warned.has(pet)) {
    warned.add(pet)
    console.warn(`[PixelPet] 없는 펫입니다: ${pet}`)
  }

  const image = useComposedImage(`pet|${pet}`, source ? [source] : [], PET_WIDTH, PET_HEIGHT, () => null)

  return <PixelCanvas image={source ? image : null} width={PET_WIDTH} height={PET_HEIGHT} scale={scale} style={style} />
}
