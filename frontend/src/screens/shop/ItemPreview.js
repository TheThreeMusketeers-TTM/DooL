import { StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import PixelPart from '../../components/pixel/PixelPart.js'
import PixelSprite from '../../components/pixel/PixelSprite.js'
import { FURNITURE_SPRITES, petAccessorySource } from '../../pixel/sprites.js'
import { colors } from '../../theme/colors.js'

/**
 * 상점 아이템 그림. size×size 칸 안에 그린다.
 * 캐릭터 아이템은 그 부분만(헤어는 머리, 옷은 옷만), 가구는 가구 그림으로, 그림이 아직 없는 아이템은 '준비 중'으로 보여준다.
 * colors: 캐릭터 아이템을 칠할 사용자 색 (없으면 기본색). body: 헤어를 얹을 몸이자, 몸마다 그림이 있는 옷을 보여줄 몸 (없으면 아이템에 적힌 몸)
 */
export default function ItemPreview({ preview, size, colors, body }) {
  if (preview.type === 'character') {
    // 몸마다 그림이 있는 옷은 보는 몸의 그림 (몸을 모르면 여성)
    const shown = preview.items ? preview.items[body ?? 'FEMALE'] ?? Object.values(preview.items)[0] : preview.item
    return <PixelPart layer={preview.layer} item={shown} body={body ?? preview.body} colors={colors} size={size} />
  }
  if (preview.type === 'furniture') {
    return <PixelSprite cacheKey={`furniture|${preview.item}`} source={FURNITURE_SPRITES[preview.item]} size={size} />
  }
  if (preview.type === 'petAccessory') {
    const source = petAccessorySource(preview.item, 5)
    if (source) return <PixelSprite cacheKey={`pet-acc|${preview.item}|5`} source={source} size={size} />
  }
  if (preview.type === 'icon') {
    return (
      <View style={[styles.box, { width: size, height: size }]}>
        <PixelIcon name={preview.name} width={Math.round(size * 0.55)} />
      </View>
    )
  }
  return (
    <View style={[styles.box, styles.placeholder, { width: size * 0.8, height: size * 0.8, margin: size * 0.1 }]}>
      <Text style={styles.placeholderText}>그림{'\n'}준비 중</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  placeholder: { borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primaryLine },
  placeholderText: { fontSize: 11, lineHeight: 15, color: colors.faint, textAlign: 'center' },
})
