import { useEffect, useRef } from 'react'
import { Animated, Easing } from 'react-native'

const easeInOut = Easing.inOut(Easing.ease)

/** 0 → 1 → 0을 되풀이하는 값. run이 false면 0에 멈춰 있다 */
export function useWave(duration, run, delay = 0) {
  const value = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (!run) {
      value.setValue(0)
      return undefined
    }
    const half = (toValue) => Animated.timing(value, { toValue, duration: duration / 2, easing: easeInOut, useNativeDriver: true })
    const loop = Animated.loop(Animated.sequence([half(1), half(0)]))
    const timer = setTimeout(() => loop.start(), delay)
    return () => {
      clearTimeout(timer)
      loop.stop()
    }
  }, [value, duration, run, delay])
  return value
}
