import { useRef, useState } from 'react'
import { Animated, Easing, PanResponder, useWindowDimensions } from 'react-native'

// start(dp)만큼 아래로 움직이면 쓸기로 본다. 화면 높이의 ratio를 넘거나, min(dp)을 넘고 speed보다 빠르면 닫는다
const DOWN = { start: 10, ratio: 0.2, speed: 0.5, min: 30, ms: 200 }

/**
 * 화면을 아래로 쓸어내려 닫기. 손가락을 따라 내려가고, 조금만 내리면 제자리로 돌아온다.
 * 내린 자리에 뒤 화면이 보이도록 Modal에는 transparent를 준다.
 * @param {() => void} onClose 화면이 다 내려간 뒤에 부른다
 * @returns {{ handlers: object, style: object, pulling: boolean, onHold: (held: boolean) => void }}
 *   handlers와 style은 화면을 감싼 Animated.View에. pulling은 내려오는 동안 true. onHold로 꾹 누르는 중이라고 알리면 그동안은 쓸리지 않는다
 */
export function useSwipeDown(onClose) {
  const { height } = useWindowDimensions()
  const [pulling, setPulling] = useState(false)
  const y = useRef(new Animated.Value(0)).current
  const held = useRef(false)
  const closing = useRef(false)

  const settle = (dy, speed) => {
    const close = dy > height * DOWN.ratio || (dy > DOWN.min && speed > DOWN.speed)
    closing.current = close
    Animated.timing(y, { toValue: close ? height : 0, duration: DOWN.ms, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return
      if (close) latest.current.onClose()
      else setPulling(false)
    })
  }

  const latest = useRef(null)
  latest.current = { settle, onClose }
  const pan = useRef(null)
  if (!pan.current) {
    pan.current = PanResponder.create({
      // 누르기보다 먼저 가져와야 손을 뗄 때 버튼이 눌리지 않는다
      onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => !held.current && !closing.current && dy > DOWN.start && dy > Math.abs(dx) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => setPulling(true),
      onPanResponderMove: (_, { dy }) => y.setValue(Math.max(0, dy)),
      onPanResponderRelease: (_, { dy, vy }) => latest.current.settle(dy, vy),
      onPanResponderTerminate: () => latest.current.settle(0, 0),
    }).panHandlers
  }
  const onHold = useRef((now) => {
    held.current = now
  }).current

  return { handlers: pan.current, style: { transform: [{ translateY: y }] }, pulling, onHold }
}
