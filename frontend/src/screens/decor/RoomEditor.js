import { useLayoutEffect, useRef, useState } from 'react'
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native'
import { Canvas, FilterMode, Image, MipmapMode } from '@shopify/react-native-skia'
import { Text } from '../../components/AppText.js'
import { PixelCharacter, PixelPet } from '../../components/pixel'
import { FLAT_FURNITURE, FURNITURE_SIZE, FURNITURE_SPRITES, drawableParts } from '../../pixel/sprites.js'
import { paintFurniture } from '../../pixel/furnitureColors.js'
import { usePixelImage } from '../../pixel/useComposedImage.js'
import { useRepaintingCanvasRef } from '../../components/pixel/repaint.js'
import { colors } from '../../theme/colors.js'
import { MAX_LEVEL } from '../../utils/petGrowth.js'
import { COMPANION_SPOTS, ROOM_HEIGHT, ROOM_SPOTS, ROOM_WIDTH, isInFront, overlapsStanding, splitFurniture } from '../home/roomLayout.js'
import { useRoomImage } from '../home/useRoomImage.js'
import { ROOM_CENTER_X, ROOM_CENTER_Y, furnitureEdges, ordered, snapToCenter } from './furniture.js'

const NEAREST = { filter: FilterMode.Nearest, mipmap: MipmapMode.None }
const TAP_SLOP = 6 // 이만큼(dp) 안 움직이고 떼면 끈 게 아니라 누른 것
const MENU_HEIGHT = 34
const LAYER_HEIGHT = 34 // 캐릭터 앞/뒤 줄
const MENU_WIDTH = 200

/** 가구 그림. color가 있으면 칠할 수 있는 부분을 그 색으로 바꾼다 */
export function useFurnitureImage(item, color) {
  const source = FURNITURE_SPRITES[item]
  return usePixelImage(`furniture|${item}|${color ?? ''}`, source ? [source] : [], ([art]) => paintFurniture(art, item, color))
}

// 놓인 가구 하나. 끄는 동안은 Animated 값만 바꿔서 화면 전체를 다시 그리지 않고, 손을 떼면 도트 단위로 맞춰 알린다
// 끄는 동안 가구가 방 가운데에 붙으면 onGuide({ x, y })로 가운데 선을 띄운다 (바뀔 때만 불러서 다시 그리기를 줄인다)
function FurniturePiece({ f, scale, selected, onSelect, onMove, onDragging, onGuide }) {
  const image = useFurnitureImage(f.item, f.color)
  const canvasRef = useRepaintingCanvasRef()
  const pan = useRef(new Animated.ValueXY()).current
  const latest = useRef(null)
  latest.current = { f, scale, onSelect, onMove, onDragging, onGuide, w: image?.width() ?? 0, h: image?.height() ?? 0 }
  const guide = useRef({ x: false, y: false })

  // 새 위치가 반영된 뒤에 끈 거리를 지운다 (먼저 지우면 한 프레임 원래 자리로 튄다)
  useLayoutEffect(() => {
    pan.setValue({ x: 0, y: 0 })
  }, [f.x, f.y, pan])

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => latest.current.onDragging(true),
      onPanResponderMove: (_, g) => {
        const { f: cur, scale: s, onGuide: show, w, h } = latest.current
        const snap = snapToCenter(cur.x + g.dx / s, cur.y + g.dy / s, w, h)
        pan.setValue({ x: (snap.x - cur.x) * s, y: (snap.y - cur.y) * s })
        if (snap.centerX !== guide.current.x || snap.centerY !== guide.current.y) {
          guide.current = { x: snap.centerX, y: snap.centerY }
          show(guide.current)
        }
      },
      onPanResponderRelease: (_, g) => {
        const { f: cur, scale: s, onSelect: select, onMove: move, onDragging: dragging, onGuide: show, w, h } = latest.current
        dragging(false)
        guide.current = { x: false, y: false }
        show(guide.current)
        if (Math.abs(g.dx) < TAP_SLOP && Math.abs(g.dy) < TAP_SLOP) {
          pan.setValue({ x: 0, y: 0 })
          select(cur.item)
          return
        }
        const { x: nx, y: ny } = snapToCenter(cur.x + g.dx / s, cur.y + g.dy / s, w, h)
        select(cur.item)
        // 맞춘 자리가 그대로면 위치가 안 바뀌어 위의 효과가 안 도니 여기서 지운다
        if (!move(cur.item, nx, ny, w, h)) pan.setValue({ x: 0, y: 0 })
      },
      onPanResponderTerminate: () => {
        latest.current.onDragging(false)
        guide.current = { x: false, y: false }
        latest.current.onGuide(guide.current)
        pan.setValue({ x: 0, y: 0 })
      },
    }),
  ).current

  if (!image) return null
  const w = image.width() * scale
  const h = image.height() * scale
  return (
    <Animated.View
      {...responder.panHandlers}
      style={[styles.abs, { left: f.x * scale, top: f.y * scale, width: w, height: h, transform: pan.getTranslateTransform() }]}
      accessibilityRole="button"
      accessibilityLabel={`가구 ${f.item}`}
      accessibilityState={{ selected }}
    >
      {/* 뒤집기는 감싼 View에 건다. 캔버스에 transform을 붙였다 뗐다 하면 오류가 나서, 값은 늘 배열로 둔다 */}
      <View style={{ width: w, height: h, transform: [{ scaleX: f.flipped ? -1 : 1 }] }}>
        <Canvas ref={canvasRef} style={{ width: w, height: h }}>
          <Image image={image} x={0} y={0} width={w} height={h} fit="fill" sampling={NEAREST} />
        </Canvas>
      </View>
      {selected && <View style={styles.selection} pointerEvents="none" />}
    </Animated.View>
  )
}

function MenuButton({ label, onPress, disabled }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={4} style={styles.menuButton} accessibilityRole="button" accessibilityState={{ disabled }}>
      <Text style={[styles.menuText, disabled && styles.menuOff]}>{label}</Text>
    </Pressable>
  )
}

function LayerButton({ label, on, onPress }) {
  return (
    <Pressable onPress={onPress} disabled={on} style={[styles.layerButton, on && styles.layerOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
      <Text style={[styles.menuText, on && styles.layerOnText]}>{label}</Text>
    </Pressable>
  )
}

/**
 * 꾸미기 방 탭의 방. 가구를 끌어서 옮기고, 누르면 선택 표시와 메뉴(뒤집기 · 앞으로 · 뒤로 · 빼기)가 뜬다. 서 있는 자리와 겹치면 캐릭터 앞/뒤도 고른다.
 * 캐릭터와 펫은 서 있는 자리를 알 수 있게 흐리게 보여준다. 가구의 앞뒤는 홈 화면과 같은 규칙으로 그린다 (splitFurniture).
 * @param {number} props.scale 도트 하나의 dp 크기
 * @param {Array} props.furniture [{ item, x, y, flipped, z, layer? }]
 * @param {string|null} props.selected 선택한 가구 item
 */
export default function RoomEditor({ background, wall, floor, wallColor, floorColor, furniture, me, partner, pet, scale, selected, onSelect, onMove, onFlip, onShift, onLayer, onRemove }) {
  const [dragging, setDragging] = useState(false)
  const [guide, setGuide] = useState({ x: false, y: false }) // 방 가운데 선 (세로 x · 가로 y)
  const room = useRoomImage({ background, wall, floor, wallColor, floorColor })
  const roomRef = useRepaintingCanvasRef()
  const width = ROOM_WIDTH * scale
  const height = ROOM_HEIGHT * scale
  const list = ordered(furniture)
  const heightOf = (item) => FURNITURE_SIZE[item]?.[1] ?? 0
  const { back, front } = splitFurniture(list, heightOf, FLAT_FURNITURE)
  const piece = (f) => (
    <FurniturePiece key={f.item} f={f} scale={scale} selected={f.item === selected} onSelect={onSelect} onMove={onMove} onDragging={setDragging} onGuide={setGuide} />
  )
  const sel = list.find((f) => f.item === selected)
  const selImage = useFurnitureImage(sel?.item, sel?.color)

  let menu = null
  if (sel && selImage && !dragging) {
    const edges = furnitureEdges(list, sel.item)
    const left = Math.min(Math.max(0, (sel.x + selImage.width() / 2) * scale - MENU_WIDTH / 2), width - MENU_WIDTH)
    // 러그처럼 바닥에 까는 가구는 늘 캐릭터 뒤라 고르지 않는다
    const companions = pet.companions?.length ?? 0
    const canLayer = !FLAT_FURNITURE.has(sel.item) && overlapsStanding(sel, [selImage.width(), selImage.height()], companions)
    const menuHeight = MENU_HEIGHT + (canLayer ? LAYER_HEIGHT : 0)
    const above = sel.y * scale - menuHeight - 6
    const top = above >= 0 ? above : (sel.y + selImage.height()) * scale + 6
    const inFront = isInFront(sel, heightOf, FLAT_FURNITURE)
    menu = (
      <View style={[styles.menu, { left, top, height: menuHeight }]}>
        <View style={styles.menuRow}>
          <MenuButton label="뒤집기" onPress={() => onFlip(sel.item)} />
          <MenuButton label="앞으로" onPress={() => onShift(sel.item, 1)} disabled={edges.front} />
          <MenuButton label="뒤로" onPress={() => onShift(sel.item, -1)} disabled={edges.back} />
          <MenuButton label="빼기" onPress={() => onRemove(sel.item)} />
        </View>
        {canLayer && (
          <View style={[styles.menuRow, styles.layerRow]}>
            <LayerButton label="캐릭터 뒤" on={!inFront} onPress={() => onLayer(sel.item, 'BACK')} />
            <LayerButton label="캐릭터 앞" on={inFront} onPress={() => onLayer(sel.item, 'FRONT')} />
          </View>
        )}
      </View>
    )
  }

  const spot = (s) => ({ position: 'absolute', left: s.x * scale, top: s.y * scale })

  return (
    <View style={{ width, height }}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => onSelect(null)} accessibilityLabel="선택 풀기">
        <Canvas ref={roomRef} style={{ width, height }}>
          {room && <Image image={room} x={0} y={0} width={width} height={height} fit="fill" sampling={NEAREST} />}
        </Canvas>
      </Pressable>

      {back.map(piece)}

      {/* 캐릭터·펫 자리. 뒤 가구를 가리지만 눌리지는 않는다 */}
      <View style={styles.ghosts} pointerEvents="none">
        <PixelCharacter parts={drawableParts(me.character.parts)} colors={me.character.colors} scale={scale} style={spot(ROOM_SPOTS.me)} />
        <PixelCharacter parts={drawableParts(partner.character.parts)} colors={partner.character.colors} scale={scale} style={spot(ROOM_SPOTS.partner)} />
        <PixelPet pet={pet.kind} level={pet.level} accessory={pet.accessory} scale={scale} style={spot(ROOM_SPOTS.pet)} />
        {(pet.companions ?? []).slice(0, COMPANION_SPOTS.length).map((c, i) => (
          <PixelPet key={c.id} pet={c.kind} level={MAX_LEVEL} accessory={c.accessory} scale={scale} style={spot(COMPANION_SPOTS[i])} />
        ))}
      </View>

      {front.map(piece)}

      {guide.x && <View style={[styles.guideV, { left: ROOM_CENTER_X * scale - 0.5, height }]} pointerEvents="none" />}
      {guide.y && <View style={[styles.guideH, { top: ROOM_CENTER_Y * scale - 0.5, width }]} pointerEvents="none" />}
      {menu}
    </View>
  )
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  guideV: { position: 'absolute', top: 0, width: 1, backgroundColor: colors.primary },
  guideH: { position: 'absolute', left: 0, height: 1, backgroundColor: colors.primary },
  selection: { position: 'absolute', top: -3, left: -3, right: -3, bottom: -3, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: 4 },
  ghosts: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.45 },
  menu: {
    position: 'absolute',
    width: MENU_WIDTH,
    justifyContent: 'center',
    padding: 3,
    borderRadius: 17,
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  layerRow: { gap: 4, marginTop: 2 },
  layerButton: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 13, backgroundColor: colors.lineSoft },
  layerOn: { backgroundColor: colors.primary },
  layerOnText: { color: colors.white },
  menuButton: { paddingHorizontal: 6, paddingVertical: 6 },
  menuText: { fontSize: 12, color: colors.text },
  menuOff: { color: colors.faint },
})
