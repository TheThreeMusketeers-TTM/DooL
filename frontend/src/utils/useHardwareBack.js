import { useEffect, useRef } from 'react'
import { BackHandler } from 'react-native'

/** 화면이 떠 있는 동안 안드로이드 뒤로 버튼을 onBack으로 돌린다 (앱이 꺼지지 않는다) */
export function useHardwareBack(onBack) {
  const latest = useRef(onBack)
  latest.current = onBack
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current()
      return true
    })
    return () => sub.remove()
  }, [])
}
