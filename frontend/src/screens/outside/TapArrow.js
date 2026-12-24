import { useEffect, useRef } from 'react'
import { Animated } from 'react-native'
import PixelIcon from '../../components/icons/PixelIcon.js'

/** 눌러 보라고 위아래로 움직이는 빨간 화살표 */
export default function TapArrow() {
  const y = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const move = (toValue) => Animated.timing(y, { toValue, duration: 420, useNativeDriver: true })
    const loop = Animated.loop(Animated.sequence([move(-6), move(0)]))
    loop.start()
    return () => loop.stop()
  }, [y])

  return (
    <Animated.View style={{ marginBottom: 4, transform: [{ translateY: y }] }} pointerEvents="none">
      <PixelIcon name="tapArrow" width={22} />
    </Animated.View>
  )
}
