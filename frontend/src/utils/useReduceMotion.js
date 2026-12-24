import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/** 폰에서 '동작 줄이기'를 켰는지. 켜져 있으면 반복 애니메이션을 멈춘다 */
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {})
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce)
    return () => sub.remove()
  }, [])
  return reduce
}
