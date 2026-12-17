import { useState } from 'react'
import { PixelRatio, StyleSheet, Text, View } from 'react-native'
import { Canvas, FilterMode, Group, Image, MipmapMode, Rect } from '@shopify/react-native-skia'
import { PixelCharacter, PixelPet } from '../../components/pixel'
import { FURNITURE_SPRITES, ROOM_SPRITES } from '../../pixel/sprites.js'
import { usePixelImage } from '../../pixel/useComposedImage.js'
import { colors } from '../../theme/colors.js'
import { ROOM_SPOTS, extendRoom, sceneLayout, shadowRects, sortFurniture } from './roomLayout.js'

const NEAREST = { filter: FilterMode.Nearest, mipmap: MipmapMode.None }
const SHADOW_COLOR = 'rgba(80, 60, 70, 0.16)'

// 가구 하나. 좌우 뒤집기는 그림 가운데를 기준으로 뒤집는다.
function Furniture({ item, x, y, flipped, scale }) {
  const source = FURNITURE_SPRITES[item]
  const image = usePixelImage(`furniture|${item}`, source ? [source] : [], ([layer]) => layer)
  if (!image) return null

  const w = image.width() * scale
  const h = image.height() * scale
  const left = x * scale
  const top = y * scale
  const transform = flipped ? [{ translateX: left + w }, { scaleX: -1 }, { translateX: -left }] : undefined

  return (
    <Group transform={transform}>
      <Image image={image} x={left} y={top} width={w} height={h} fit="fill" sampling={NEAREST} />
    </Group>
  )
}

// 방 배경 · 가구 · 그림자 (한 캔버스에 그린다)
function RoomCanvas({ room, layout }) {
  const { scale, cols, rows, artX, artY } = layout
  const source = ROOM_SPRITES[room.background]
  const background = usePixelImage(`room|${room.background}|${cols}x${rows}`, source ? [source] : [], ([art]) =>
    extendRoom(art, layout),
  )

  // 가구·그림자 좌표는 방 그림 기준이라 방 그림이 놓인 자리만큼 옮겨서 그린다
  return (
    <Canvas style={{ width: cols * scale, height: rows * scale }}>
      {background && (
        <Image image={background} x={0} y={0} width={cols * scale} height={rows * scale} fit="fill" sampling={NEAREST} />
      )}
      <Group transform={[{ translateX: artX * scale }, { translateY: artY * scale }]}>
        {sortFurniture(room.furniture ?? []).map((f, i) => (
          <Furniture key={`${f.item}-${i}`} {...f} scale={scale} />
        ))}
        {Object.values(ROOM_SPOTS).flatMap((spot, i) =>
          shadowRects(spot.shadow).map((r, j) => (
            <Rect key={`${i}-${j}`} x={r.x * scale} y={r.y * scale} width={r.w * scale} height={r.h * scale} color={SHADOW_COLOR} />
          )),
        )}
      </Group>
    </Canvas>
  )
}

function NameTag({ text, variant }) {
  return (
    <View style={[styles.tag, styles[variant]]}>
      <Text style={[styles.tagText, styles[`${variant}Text`]]}>{text}</Text>
    </View>
  )
}

// 홈의 방 장면. 영역을 꽉 채우도록 방을 그리고, 두 사람의 캐릭터와 펫을 배치한다.
// children(상단 정보, 하단 미션 등)은 장면 위에 겹쳐 그린다.
export default function RoomStage({ home, children }) {
  const [area, setArea] = useState({ width: 0, height: 0 })
  const layout = sceneLayout(area.width, area.height, PixelRatio.get())

  // 방 그림 좌표(x, y) → 영역 안의 dp 위치
  const at = (x, y) =>
    layout && {
      left: layout.left + (layout.artX + x) * layout.scale,
      top: layout.top + (layout.artY + y) * layout.scale,
    }
  // 이름표는 가운데 정렬이라 넓은 상자 안에 넣고 상자 가운데를 좌표에 맞춘다
  const labelAt = (spot) => {
    const p = at(spot.label.x, spot.label.y)
    return { left: p.left - LABEL_BOX / 2, top: p.top, width: LABEL_BOX }
  }

  return (
    <View style={styles.area} onLayout={(e) => setArea(e.nativeEvent.layout)}>
      {layout && (
        <>
          <View style={[styles.abs, { left: layout.left, top: layout.top }]}>
            <RoomCanvas room={home.room} layout={layout} />
          </View>

          <PixelCharacter {...home.me.character} scale={layout.scale} style={[styles.abs, at(ROOM_SPOTS.me.x, ROOM_SPOTS.me.y)]} />
          <PixelCharacter
            {...home.partner.character}
            scale={layout.scale}
            style={[styles.abs, at(ROOM_SPOTS.partner.x, ROOM_SPOTS.partner.y)]}
          />
          <PixelPet pet={home.pet.kind} scale={layout.scale} style={[styles.abs, at(ROOM_SPOTS.pet.x, ROOM_SPOTS.pet.y)]} />

          <View style={[styles.abs, styles.labelBox, labelAt(ROOM_SPOTS.me)]}>
            <NameTag text={`${home.me.name} · 나`} variant="me" />
          </View>
          <View style={[styles.abs, styles.labelBox, labelAt(ROOM_SPOTS.partner)]}>
            <NameTag text={home.partner.name} variant="partner" />
          </View>
          <View style={[styles.abs, styles.labelBox, labelAt(ROOM_SPOTS.pet)]}>
            <NameTag text={home.pet.name} variant="pet" />
          </View>
        </>
      )}
      {children}
    </View>
  )
}

const LABEL_BOX = 120

const styles = StyleSheet.create({
  area: { flex: 1, overflow: 'hidden', backgroundColor: colors.white },
  abs: { position: 'absolute' },
  labelBox: { alignItems: 'center' },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  tagText: { fontSize: 11, fontWeight: '800' },
  me: { backgroundColor: '#FDE8EE' },
  meText: { color: '#C2557A' },
  partner: { backgroundColor: '#E7F0FB' },
  partnerText: { color: '#3F6FB0' },
  pet: {
    backgroundColor: 'rgba(255,255,255,0.94)',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  petText: { color: colors.text },
})
