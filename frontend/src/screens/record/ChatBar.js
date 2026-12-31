import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { subject } from '../outside/letterDate.js'
import { countUnread } from './chatRead.js'
import { withAnd } from './questionText.js'
import SendIcon from './SendIcon.js'

const LOCKED = '둘 다 답하면 열려요'
const NOTICE_MS = 2500

/**
 * 내가 답한 질문 화면 맨 아래(탭바 위)에 고정된 채팅 줄. 입력칸처럼 보이지만 버튼이다. 글 질문과 사진 질문이 같이 쓴다.
 * 쓰다 만 글처럼 보이지 않게 대화 내용은 넣지 않는다.
 * 둘 다 답했으면 안 읽은 짝꿍 말의 수를 보여 주고, 나만 답했으면 흐리게 잠근 채 누를 때 짧게 안내만 한다.
 * @param {object} props.detail fetchQuestion 결과
 * @param {() => void} props.onOpen 채팅 화면 열기. 잠겨 있으면 부르지 않는다
 */
export default function ChatBar({ detail, onOpen }) {
  const locked = !detail.bothAnswered
  const [noticed, setNoticed] = useState(0) // 잠긴 줄을 누른 횟수. 0이면 안내를 숨긴다
  useEffect(() => {
    if (!noticed) return undefined
    const timer = setTimeout(() => setNoticed(0), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [noticed])

  const title = `${withAnd(detail.partner.nickname)} 채팅하기`
  const unread = locked ? 0 : countUnread(detail)
  let line = title
  if (locked) line = noticed ? `아직이에요. ${subject(detail.partner.nickname)} 답하면 열려요` : LOCKED

  return (
    <View style={styles.area}>
      <Pressable
        onPress={locked ? () => setNoticed(noticed + 1) : onOpen}
        accessibilityRole="button"
        accessibilityLabel={[title, locked && '잠김', unread > 0 && `새 메시지 ${unread}개`, locked && line].filter(Boolean).join(', ')}
        style={({ pressed }) => [styles.pill, locked && styles.locked, pressed && styles.pressed]}
      >
        <Text
          style={[styles.text, locked && noticed > 0 && styles.notice]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          accessibilityLiveRegion={locked ? 'polite' : 'none'}
        >
          {line}
        </Text>
        {unread > 0 && (
          <Text style={styles.unread} maxFontSizeMultiplier={1.3}>
            새 메시지 {unread}
          </Text>
        )}
        {locked ? (
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.faint} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Rect x={4} y={11} width={16} height={10} rx={2.5} />
            <Path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
          </Svg>
        ) : (
          <SendIcon color={colors.primary} />
        )}
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  area: { paddingVertical: 8, paddingHorizontal: 24, backgroundColor: colors.white },
  pill: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, borderRadius: 22, backgroundColor: colors.primarySoft },
  locked: { backgroundColor: colors.lineSoft },
  text: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.faint },
  notice: { color: colors.primaryText },
  unread: { fontSize: 11, lineHeight: 16, color: colors.primaryText },
  pressed: { opacity: 0.8 },
})
