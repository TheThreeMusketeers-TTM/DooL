import { useLayoutEffect, useRef, useState } from 'react'

const NEAR_END = 60

/**
 * 채팅 목록의 스크롤. 열면 마지막 말부터 보인다.
 * 내가 보냈거나 맨 아래를 보고 있을 때 새 말이 오면 따라 내려가고, 위를 읽는 중이면 그대로 두고 알려만 준다.
 * @param {object[]} talk 대화 (하나 이상)
 * @param {number} myId 내 회원 id
 * @param {boolean} keyboardOpen 키보드가 올라오면 마지막 말을 입력칸 바로 위에 보여 준다
 * @returns {{ props: object, atEnd: boolean, unread: boolean, toEnd: () => void }} props는 ScrollView에 넣는다
 */
export function useChatScroll(talk, myId, keyboardOpen) {
  const ref = useRef(null)
  const size = useRef({ content: 0, view: 0, y: 0 })
  const opening = useRef(true) // 처음 자리를 잡는 중
  const follow = useRef(false) // 다음에 내용이 길어지면 맨 아래로
  const [atEnd, setAtEnd] = useState(true)
  const [unread, setUnread] = useState(false)
  const last = talk.at(-1)
  const seen = useRef(last.id)

  const isAtEnd = () => size.current.content - size.current.view - size.current.y < NEAR_END
  const update = (part) => {
    Object.assign(size.current, part)
    if (opening.current) return
    const end = isAtEnd()
    setAtEnd(end)
    if (end) setUnread(false)
  }
  const toEnd = (animated = true) => ref.current?.scrollToEnd({ animated })
  // 목록과 내용의 크기를 둘 다 안 뒤에 맨 아래에서 시작한다
  const open = () => {
    const { content, view, y } = size.current
    if (!opening.current || !content || !view) return
    opening.current = false
    size.current.y = Math.max(y, content - view)
    toEnd(false)
  }

  useLayoutEffect(() => {
    if (seen.current === last.id) return
    seen.current = last.id
    if (last.userId === myId || isAtEnd()) follow.current = true
    else setUnread(true)
  }, [last, myId])

  return {
    atEnd,
    unread,
    toEnd: () => toEnd(),
    props: {
      ref,
      scrollEventThrottle: 32,
      onScroll: ({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) =>
        update({ y: contentOffset.y, content: contentSize.height, view: layoutMeasurement.height }),
      onContentSizeChange: (_, content) => {
        if (follow.current) {
          size.current.content = content
          follow.current = false
          toEnd()
        } else update({ content })
        open()
      },
      onLayout: ({ nativeEvent }) => {
        update({ view: nativeEvent.layout.height })
        open()
        if (keyboardOpen) toEnd(false)
      },
    },
  }
}
