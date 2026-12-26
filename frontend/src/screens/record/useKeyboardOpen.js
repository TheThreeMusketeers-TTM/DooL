import { useEffect, useState } from 'react'
import { Keyboard, Platform } from 'react-native'

const IOS = Platform.OS === 'ios'

/** 키보드가 올라와 있는지. 올라와 있으면 아래 안전 영역만큼 더 띄울 필요가 없다 */
export function useKeyboardOpen() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const subs = [
      Keyboard.addListener(IOS ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true)),
      Keyboard.addListener(IOS ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false)),
    ]
    return () => subs.forEach((sub) => sub.remove())
  }, [])
  return open
}
