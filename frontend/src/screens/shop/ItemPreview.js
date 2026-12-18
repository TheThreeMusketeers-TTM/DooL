import { StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { PixelCharacter } from '../../components/pixel'
import PixelSprite from '../../components/pixel/PixelSprite.js'
import { SPRITE_HEIGHT } from '../../pixel/palette.js'
import { FURNITURE_SPRITES } from '../../pixel/sprites.js'
import { colors } from '../../theme/colors.js'

/**
 * 상점 아이템 그림. size×size 칸 안에 그린다.
 * 캐릭터 아이템은 몸에 입혀서, 가구는 가구 그림으로, 그림이 아직 없는 아이템은 '준비 중'으로 보여준다.
 */
export default function ItemPreview({ preview, size }) {
  if (preview.type === 'character') {
    const scale = Math.max(1, Math.floor(size / SPRITE_HEIGHT))
    return (
      <View style={[styles.box, { width: size, height: size }]}>
        <PixelCharacter parts={{ body: preview.body, [preview.layer]: preview.item }} scale={scale} />
      </View>
    )
  }
  if (preview.type === 'furniture') {
    return <PixelSprite cacheKey={`furniture|${preview.item}`} source={FURNITURE_SPRITES[preview.item]} size={size} />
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
