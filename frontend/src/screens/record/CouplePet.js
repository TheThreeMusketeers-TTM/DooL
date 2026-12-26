import { PixelRatio, StyleSheet, View } from 'react-native'
import { PixelPet } from '../../components/pixel'
import { centerPet } from './petBounds.js'

const EGG = { kind: 'PENG', level: 1, accessory: null } // 알은 펫 종류와 상관없이 같은 그림이다

/**
 * 우리 커플의 펫. 기록 탭에서 펫을 보여 줄 때는 모두 이것을 쓴다.
 * 그림 틀(20×20)이 아니라 실제로 보이는 모양을 정사각형 상자 정가운데에 맞춘다. 꾸미기 아이템은 씌우되 재지 않는다.
 * @param {{ kind: string|null, level: number, accessory: string|null }|null} props.pet 아직 못 받았으면 null (알을 그린다)
 * @param {number} props.box 상자의 한 변
 * @param {number} props.size 보이는 펫의 긴 쪽 길이
 */
export default function CouplePet({ pet, box, size }) {
  const { kind, level, accessory } = pet ?? EGG
  const { scale, left, top } = centerPet(kind, level, box, size, PixelRatio.roundToNearestPixel)
  return (
    <View style={{ width: box, height: box }}>
      <PixelPet pet={kind} level={level} accessory={accessory} scale={scale} style={[styles.pet, { left, top }]} />
    </View>
  )
}

const styles = StyleSheet.create({
  pet: { position: 'absolute' },
})
