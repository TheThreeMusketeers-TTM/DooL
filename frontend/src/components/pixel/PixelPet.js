import { View } from 'react-native'
import { PET_HEIGHT, PET_WIDTH } from '../../pixel/palette.js'
import { accessoryOffset } from '../../pixel/petAccessoryOffsets.js'
import { accessoryOrigin, petSprite } from '../../pixel/petStages.js'
import { PET_ACCESSORY_SPRITES, petAccessorySource } from '../../pixel/sprites.js'
import { usePixelImage, useComposedImage } from '../../pixel/useComposedImage.js'
import PixelCanvas from './PixelCanvas.js'

// 펫 소품. 펫 단계에 맞는 크기의 그림을 그 단계의 머리·목 자리에 놓고, 소품·펫·단계별 보정값만큼 옮긴다. 그림이 없거나 알이면 그리지 않는다
function PetAccessory({ pet, level, accessory, scale }) {
  const def = PET_ACCESSORY_SPRITES[accessory]
  const source = petAccessorySource(accessory, level)
  const image = usePixelImage(`pet-acc|${accessory}|${level}`, source ? [source] : [], ([layer]) => layer)
  if (!def || !image) return null
  const w = image.width()
  const h = image.height()
  const origin = accessoryOrigin(pet, level, def.anchor, w, h)
  if (!origin) return null
  const offset = accessoryOffset(accessory, pet, level)
  const x = origin.x + offset.x
  const y = origin.y + offset.y
  return <PixelCanvas image={image} width={w} height={h} scale={scale} style={{ position: 'absolute', left: x * scale, top: y * scale }} />
}

/**
 * 펫(20×20)을 그린다. 펫은 색을 바꾸지 않고 PNG 색 그대로 그린다.
 *
 * @param {string} props.pet   펫 키. 예: 'PENG', 'HAM', 'OTTER', 'REDPANDA', 'HEDGEHOG', 'CAPY'
 * @param {number} props.level 성장 단계(1 알 ~ 5 성체). 없으면 성체. 단계 그림이 없는 펫은 기본 그림
 * @param {string} props.accessory 펫 소품 키 (sprites.js의 PET_ACCESSORY_SPRITES). 없으면 소품 없이
 * @param {number} props.scale 배율. 1이면 20×20 크기
 * @param {object} props.style 바깥 View 스타일 (선택)
 */
const warned = new Set()

export default function PixelPet({ pet, level = 5, accessory = null, scale = 1, style }) {
  const source = petSprite(pet, level)
  if (!source && __DEV__ && !warned.has(pet)) {
    warned.add(pet)
    console.warn(`[PixelPet] 없는 펫입니다: ${pet}`)
  }

  const image = useComposedImage(`pet|${pet}|${level}`, source ? [source] : [], PET_WIDTH, PET_HEIGHT, () => null)

  const canvas = <PixelCanvas image={source ? image : null} width={PET_WIDTH} height={PET_HEIGHT} scale={scale} style={accessory ? null : style} />
  if (!accessory) return canvas
  return (
    <View style={style}>
      {canvas}
      <PetAccessory pet={pet} level={level} accessory={accessory} scale={scale} />
    </View>
  )
}
