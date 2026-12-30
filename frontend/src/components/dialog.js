import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Keyboard, Platform } from 'react-native'
import { MODAL_CLOSE_MS } from '../screens/notification/noticeContext.js'
import ConfirmDialogModal from './ConfirmDialogModal.js'

let state = { queue: [], hosts: [] }
const listeners = new Set()
const update = (change) => {
  state = { ...state, ...change }
  listeners.forEach((listener) => listener())
}
const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Alert.alert 대신 쓰는 공용 팝업. 인자가 같고 버튼은 2개까지. 버튼을 안 주면 '확인' 하나 */
export function showDialog(title, message, buttons) {
  Keyboard.dismiss()
  update({ queue: [...state.queue, { title, message, buttons: buttons?.length ? buttons : [{ text: '확인' }] }] })
}

/**
 * 팝업이 뜨는 자리. 앱 바닥과, 팝업을 띄우는 화면의 Modal 안에 하나씩 둔다.
 * 아이폰은 맨 위 창 안에서만 새 창이 열리므로, 가장 나중에 생긴 자리 한 곳에서만 그린다.
 */
export function DialogHost() {
  const id = useRef({}).current
  const { queue, hosts } = useSyncExternalStore(subscribe, () => state)

  useEffect(() => {
    update({ hosts: [...state.hosts, id] })
    return () => update({ hosts: state.hosts.filter((host) => host !== id) })
  }, [id])

  const dialog = hosts[hosts.length - 1] === id ? queue[0] : null
  if (!dialog) return null

  const [first, second] = dialog.buttons
  const press = (button) => {
    update({ queue: state.queue.slice(1) })
    if (!button.onPress) return
    // 아이폰은 팝업이 닫히기 전에 화면까지 닫으면 멈출 수 있다
    if (Platform.OS === 'ios') setTimeout(button.onPress, MODAL_CLOSE_MS)
    else button.onPress()
  }
  // 바깥을 누르거나 뒤로 가기: 취소 버튼이 있거나 버튼이 하나일 때만 닫는다
  const escape = second ? dialog.buttons.find((button) => button.style === 'cancel') : first

  return (
    <ConfirmDialogModal
      visible
      title={dialog.title}
      message={dialog.message}
      cancelLabel={second ? first.text : null}
      confirmLabel={(second ?? first).text}
      destructive={(second ?? first).style === 'destructive'}
      onCancel={() => press(first)}
      onConfirm={() => press(second ?? first)}
      onDismiss={() => escape && press(escape)}
    />
  )
}
