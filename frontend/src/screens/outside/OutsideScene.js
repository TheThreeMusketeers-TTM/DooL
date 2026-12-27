import { memo, useMemo, useState } from 'react'
import { PixelRatio, Pressable, StyleSheet, View } from 'react-native'
import { Rect } from '@shopify/react-native-skia'
import { PixelPet } from '../../components/pixel'
import { RepaintingCanvas } from '../../components/pixel/repaint.js'
import { fitRoom } from '../home/roomLayout.js'
import { OUTSIDE_HEIGHT, OUTSIDE_SPOTS, OUTSIDE_WIDTH, mailboxRects, outsideRects } from './outsideShapes.js'

const RectLayer = memo(function RectLayer({ rects, scale, width, height }) {
  return (
    <RepaintingCanvas style={[styles.abs, { width, height }]} pointerEvents="none">
      {rects.map(([color, x, y, w, h], i) => (
        <Rect key={i} x={x * scale} y={y * scale} width={w * scale} height={h * scale} color={color} antiAlias={false} />
      ))}
    </RepaintingCanvas>
  )
})

// 도트 하나가 실제 픽셀 정수 개가 되게 맞추고, 장면 아래를 영역 아래에 붙인다
function layoutOf({ width, height }) {
  const { scale } = fitRoom(width, height, PixelRatio.get())
  if (!scale) return null
  const cols = Math.max(OUTSIDE_WIDTH, Math.ceil(width / scale - 1e-6))
  const rows = Math.ceil(height / scale - 1e-6)
  return { scale, cols, rows, left: (width - cols * scale) / 2, top: height - rows * scale }
}

/**
 * 집 앞 장면.
 * overlay(at, scale): 장면 위에 겹칠 말풍선·숫자. at(x, y)는 장면 그림(128×224) 좌표의 화면 위치
 */
export default function OutsideScene({ pet, hasMail, onPressMailbox, onPressPet, overlay }) {
  const [area, setArea] = useState({ width: 0, height: 0 })
  const layout = useMemo(() => layoutOf(area), [area])
  const background = useMemo(() => layout && outsideRects(layout.cols, layout.rows), [layout])
  const mailbox = useMemo(() => layout && mailboxRects(layout.cols, layout.rows, hasMail), [layout, hasMail])

  const at = (x, y) => ({
    left: layout.left + (Math.floor((layout.cols - OUTSIDE_WIDTH) / 2) + x) * layout.scale,
    top: layout.top + (layout.rows - OUTSIDE_HEIGHT + y) * layout.scale,
  })
  const { pet: petSpot, mailbox: box } = OUTSIDE_SPOTS

  return (
    <View style={styles.area} onLayout={(e) => setArea(e.nativeEvent.layout)}>
      {layout && (
        <>
          <View style={[styles.abs, { left: layout.left, top: layout.top }]} pointerEvents="none">
            <View style={{ width: layout.cols * layout.scale, height: layout.rows * layout.scale }}>
              <RectLayer rects={background} scale={layout.scale} width={layout.cols * layout.scale} height={layout.rows * layout.scale} />
              <RectLayer rects={mailbox} scale={layout.scale} width={layout.cols * layout.scale} height={layout.rows * layout.scale} />
            </View>
          </View>
          <Pressable onPress={onPressPet} style={[styles.abs, at(petSpot.x, petSpot.y)]} accessibilityRole="button" accessibilityLabel="펫">
            <PixelPet pet={pet.kind} level={pet.level} accessory={pet.accessory} scale={layout.scale} />
          </Pressable>
          <Pressable
            onPress={onPressMailbox}
            style={[styles.abs, at(box.x, box.y), { width: box.w * layout.scale, height: box.h * layout.scale }]}
            accessibilityRole="button"
            accessibilityLabel="우체통"
          />
          {overlay?.(at, layout.scale)}
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  area: { flex: 1, overflow: 'hidden', backgroundColor: '#cfe8f8' },
  abs: { position: 'absolute' },
})
