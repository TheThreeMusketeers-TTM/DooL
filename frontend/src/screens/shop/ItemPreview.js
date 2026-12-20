import { StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import PixelPart from '../../components/pixel/PixelPart.js'
import PixelSprite, { FittedImage } from '../../components/pixel/PixelSprite.js'
import { stretchLetter } from '../../pixel/letterPaper.js'
import { FLOOR_SPRITES, FURNITURE_SPRITES, LETTER_SPRITES, ROOM_SPRITES, WALL_SPRITES, petAccessorySource } from '../../pixel/sprites.js'
import { usePixelImage } from '../../pixel/useComposedImage.js'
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
  if (BASIC_TILES[preview.item]) {
    return <BasicTileThumb item={preview.item} size={size} />
  }
  const tile = preview.type === 'wall' ? WALL_SPRITES[preview.item] : preview.type === 'floor' ? FLOOR_SPRITES[preview.item] : null
  if (tile) {
    return <TileThumb item={preview.item} source={tile} size={size} />
  }
  if (preview.type === 'letter' && LETTER_SPRITES[preview.item]) {
    return <LetterThumb item={preview.item} size={size} />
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

// 편지지는 세로로 길어서 줄칸을 두 줄로 줄여 머리·꼬리 꾸밈이 잘 보이게 한다
const LETTER_THUMB_LINES = 2

// 벽지·바닥 무늬는 타일을 이 칸 수만큼 반복해서 보여준다
const TILE_THUMB = 32

function repeatTile(tile, w, h) {
  const data = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = ((y % tile.height) * tile.width + (x % tile.width)) * 4
      data.set(tile.data.subarray(s, s + 4), (y * w + x) * 4)
    }
  }
  return { data, width: w, height: h }
}

function TileThumb({ item, source, size }) {
  const image = usePixelImage(`tile-thumb|${item}`, [source], ([tile]) => repeatTile(tile, TILE_THUMB, TILE_THUMB))
  return <FittedImage image={image} size={size} />
}

// 기본 벽지·바닥은 따로 그린 무늬가 없어서, 기본 방 그림에서 창문 없는 오른쪽 벽 · 바닥을 한 칸 잘라 보여준다
const BASIC_TILES = { WALL_BASIC: { x: 96, y: 0 }, FLOOR_BASIC: { x: 96, y: 134 } }

function cropArt(art, x0, y0, w, h) {
  const data = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) data.set(art.data.subarray(((y0 + y) * art.width + x0) * 4, ((y0 + y) * art.width + x0 + w) * 4), y * w * 4)
  return { data, width: w, height: h }
}

function BasicTileThumb({ item, size }) {
  const { x, y } = BASIC_TILES[item]
  const image = usePixelImage(`tile-thumb|${item}`, [ROOM_SPRITES.ROOM_WHITE_PLAIN], ([art]) => cropArt(art, x, y, TILE_THUMB, TILE_THUMB))
  return <FittedImage image={image} size={size} />
}

function LetterThumb({ item, size }) {
  const image = usePixelImage(`letter-thumb|${item}`, [LETTER_SPRITES[item].source], ([art]) => stretchLetter(art, LETTER_THUMB_LINES))
  return <FittedImage image={image} size={size} />
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  placeholder: { borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primaryLine },
  placeholderText: { fontSize: 11, lineHeight: 15, color: colors.faint, textAlign: 'center' },
})
