import { useEffect, useState } from 'react'
import { Keyboard } from 'react-native'

/**
 * 올라와 있는 키보드의 높이. 내려가 있으면 0.
 * 아이폰은 창이 열리면서 키보드가 뜰 때 will 이벤트의 순서가 섞일 수 있어, 다 뜬 뒤(did)에 한 번 더 맞춘다.
 */
export function useKeyboardHeight() {
  const [height, setHeight] = useState(0)
  useEffect(() => {
    const show = (event) => setHeight(event.endCoordinates.height)
    const hide = () => setHeight(0)
    const subs = [
      Keyboard.addListener('keyboardWillShow', show),
      Keyboard.addListener('keyboardDidShow', show),
      Keyboard.addListener('keyboardWillHide', hide),
      Keyboard.addListener('keyboardDidHide', hide),
    ]
    return () => subs.forEach((sub) => sub.remove())
  }, [])
  return height
}
