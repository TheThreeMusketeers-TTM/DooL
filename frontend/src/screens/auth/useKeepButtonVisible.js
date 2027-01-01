import { useEffect, useRef } from 'react'
import { Keyboard } from 'react-native'

const RESIZE_MS = 100 // 키보드만큼 화면이 줄어든 다음에 스크롤한다

/**
 * 작은 폰에서 키보드가 올라오면 버튼이 화면 아래로 밀린다. 마지막 입력칸을 쓰는 동안 맨 아래(버튼)까지 스크롤한다.
 * scrollRef는 화면 틀(AuthLayout, ResetLayout)에, lastField는 마지막 입력칸에 넣는다
 */
export default function useKeepButtonVisible() {
  const scrollRef = useRef(null)
  const active = useRef(false)

  const timer = useRef(null)

  const scroll = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), RESIZE_MS)
  }

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      if (active.current) scroll()
    })
    return () => {
      clearTimeout(timer.current)
      sub.remove()
    }
  }, [])

  const lastField = {
    onFocus: () => {
      active.current = true
      scroll() // 앞 칸에서 넘어오면 키보드가 이미 떠 있어 keyboardDidShow가 오지 않는다
    },
    onBlur: () => {
      active.current = false
    },
  }
  return { scrollRef, lastField }
}
