import { memo, useMemo, useState } from 'react'
import { Animated, PixelRatio, Pressable, StyleSheet, View } from 'react-native'
import { FilterMode, Image, MipmapMode, Rect } from '@shopify/react-native-skia'
import { PixelCharacter, PixelPet } from '../../components/pixel'
import { RepaintingCanvas } from '../../components/pixel/repaint.js'
import { drawableParts } from '../../pixel/sprites.js'
import { sceneLayout } from '../home/roomLayout.js'
import { useRoomImage } from '../home/useRoomImage.js'
import { BOARD_RECTS, FRONT_RECTS, GLOW_RECTS, STUDY_SPOTS, nightRects } from './studyShapes.js'

const NEAREST = { filter: FilterMode.Nearest, mipmap: MipmapMode.None }
const NIGHT = 'rgba(40, 32, 90, 0.56)'
const ROOM = { background: 'STUDY_ROOM_WHITE' }
const NIGHT_RECTS = nightRects()
const FLOOR_BELOW = 20 // 화면이 길어지면 바닥 대신 벽지를 늘린다

// 방 그림 좌표의 캔버스 한 겹. 누르기는 아래로 넘긴다
function Layer({ layout, children }) {
  const { scale, cols, rows, left, top } = layout
  return (
    <View style={[styles.abs, { left, top }]} pointerEvents="none">
      <RepaintingCanvas style={{ width: cols * scale, height: rows * scale }}>{children}</RepaintingCanvas>
    </View>
  )
}

// 도형이 수백 개라 1초마다 타이머가 바뀔 때 다시 그리지 않게 memo로 둔다
const RectLayer = memo(function RectLayer({ rects, layout, fill }) {
  const { scale, cols, rows, artX, artY } = layout
  return (
    <Layer layout={layout}>
      {fill && <Rect x={0} y={0} width={cols * scale} height={rows * scale} color={fill} />}
      {rects.map(([color, x, y, w, h], i) => (
        <Rect key={i} x={(artX + x) * scale} y={(artY + y) * scale} width={w * scale} height={h * scale} color={color} antiAlias={false} />
      ))}
    </Layer>
  )
})

/**
 * 공부방 장면. seated에 true인 사람만 책상에 앉는다.
 * dim(Animated 0~1)이 커질수록 코르크보드가 사라지고 불 끈 방이 된다. 다시 그리지 않고 겹의 투명도만 바꿔서 끊기지 않는다.
 * overlay(at, scale): 장면 위에 겹칠 이름표·종이 글씨. at(x, y)는 방 그림 좌표의 화면 위치
 */
export default function StudyScene({ me, partner, pet, seated, dim, onPressPet, overlay }) {
  const [area, setArea] = useState({ width: 0, height: 0 })
  const layout = useMemo(() => sceneLayout(area.width, area.height, PixelRatio.get(), FLOOR_BELOW), [area.width, area.height])
  const background = useRoomImage(ROOM, layout)

  const at = (x, y) => ({ left: layout.left + (layout.artX + x) * layout.scale, top: layout.top + (layout.artY + y) * layout.scale })

  // 앉기 전에도 그려 두고 숨긴다. 시작할 때 캐릭터가 늦게 나타나지 않는다
  const character = (who, person) => (
    <PixelCharacter
      parts={drawableParts(person.character.parts)}
      colors={person.character.colors}
      scale={layout.scale}
      style={[styles.abs, at(STUDY_SPOTS[who].x, STUDY_SPOTS[who].y), !seated[who] && styles.away]}
    />
  )

  return (
    <View style={styles.area} onLayout={(e) => setArea(e.nativeEvent.layout)}>
      {layout && (
        <>
          <Layer layout={layout}>
            {background && (
              <Image image={background} x={0} y={0} width={layout.cols * layout.scale} height={layout.rows * layout.scale} fit="fill" sampling={NEAREST} />
            )}
          </Layer>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: dim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]} pointerEvents="none">
            <RectLayer rects={BOARD_RECTS} layout={layout} />
          </Animated.View>
          <RectLayer rects={seated.me ? GLOW_RECTS.both : GLOW_RECTS.partnerOnly} layout={layout} />
          {character('me', me)}
          {character('partner', partner)}
          <RectLayer rects={FRONT_RECTS} layout={layout} />
          <Pressable
            onPress={onPressPet}
            style={[styles.abs, at(STUDY_SPOTS.pet.x, STUDY_SPOTS.pet.y)]}
            accessibilityRole="button"
            accessibilityLabel="펫"
          >
            <PixelPet pet={pet.kind} level={pet.level} accessory={pet.accessory} scale={layout.scale} />
          </Pressable>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: dim }]} pointerEvents="none">
            <RectLayer rects={NIGHT_RECTS} layout={layout} fill={NIGHT} />
          </Animated.View>
          {overlay?.(at, layout.scale)}
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  area: { flex: 1, overflow: 'hidden' },
  abs: { position: 'absolute' },
  away: { opacity: 0 },
})
