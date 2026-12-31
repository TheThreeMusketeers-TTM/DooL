import { useEffect, useRef, useState } from 'react'
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors, floatShadow } from '../../theme/colors.js'
import { formatDate } from '../../utils/dday.js'
import { useReduceMotion } from '../../utils/useReduceMotion.js'
import Bubble from './Bubble.js'
import { markRead } from './chatRead.js'
import CouplePet from './CouplePet.js'
import MessageInput from './MessageInput.js'
import { QuestionHeader } from './QuestionHeader.js'
import { useChatScroll } from './useChatScroll.js'
import { useKeyboardHeight } from './useKeyboardHeight.js'

const IOS = Platform.OS === 'ios'
const PET_BOX = 80
const PET_SIZE = 72
const SMALL_PET_BOX = 44
const SMALL_PET_SIZE = 36
const HOP = 7
const FOCUS_DELAY_MS = 100 // 안드로이드는 창이 뜨자마자 부르면 키보드가 안 올라올 때가 있다
// 대화가 길면 최근 것만 펼쳐 두고, 누를 때마다 더 보여 준다
const FIRST_COUNT = 10
const MORE_COUNT = 20

const dayOf = (message) => message.createdAt.slice(0, 10)

// 대화 위에 앉아 있는 우리 펫. 새 말이 생기면(lastId가 바뀌면) 두 번 통통 뛴다
function ChatPet({ pet, lastId }) {
  const reduceMotion = useReduceMotion()
  const y = useRef(new Animated.Value(0)).current
  const seen = useRef(lastId)
  useEffect(() => {
    if (seen.current === lastId) return
    seen.current = lastId
    if (reduceMotion) return
    const move = (toValue) => Animated.timing(y, { toValue, duration: 130, useNativeDriver: true })
    Animated.sequence([move(-HOP), move(0), move(-HOP), move(0)]).start()
  }, [lastId, reduceMotion, y])
  return (
    <View style={styles.petRow}>
      <Animated.View style={{ transform: [{ translateY: y }] }}>
        <CouplePet pet={pet} box={SMALL_PET_BOX} size={SMALL_PET_SIZE} />
      </Animated.View>
    </View>
  )
}

function Messages({ detail: { me, partner, talk }, keyboardOpen }) {
  // 자리를 번호로 기억해서, 새 말이 와도 펼쳐 둔 말이 위에서 사라지지 않는다
  const [from, setFrom] = useState(() => Math.max(0, talk.length - FIRST_COUNT))
  const { props: scroll, atEnd, unread, toEnd } = useChatScroll(talk, me.userId, keyboardOpen)
  const jumpLabel = unread ? '새 메시지' : '최근 대화'
  return (
    <View style={styles.flex}>
      {/* 이전 대화를 위에 더해도 보던 말이 제자리에 있게 한다 (0번은 "이전 대화 보기" 버튼) */}
      <ScrollView {...scroll} maintainVisibleContentPosition={{ minIndexForVisible: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list}>
        {from > 0 && (
          <Pressable
            onPress={() => setFrom(Math.max(0, from - MORE_COUNT))}
            hitSlop={6}
            accessibilityRole="button"
            style={({ pressed }) => [styles.more, pressed && styles.pressed]}
          >
            <Text style={styles.moreText}>이전 대화 {from}개 보기</Text>
          </Pressable>
        )}
        {talk.slice(from).map((message, i) => {
          const mine = message.userId === me.userId
          const newDay = i === 0 || dayOf(talk[from + i - 1]) !== dayOf(message)
          return (
            <View key={message.id} style={styles.message}>
              {newDay && <Text style={styles.date}>{formatDate(dayOf(message), { weekday: false })}</Text>}
              <Bubble content={message.content} mine={mine} name={mine ? me.nickname : partner.nickname} time={message.createdAt.slice(11, 16)} />
            </View>
          )
        })}
      </ScrollView>
      {!atEnd && (
        <View style={styles.jumpRow} pointerEvents="box-none">
          <Pressable
            onPress={toEnd}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`${jumpLabel}로 내려가기`}
            style={({ pressed }) => [styles.jump, unread && styles.jumpUnread, pressed && styles.pressed]}
          >
            <Text style={[styles.jumpText, unread && styles.jumpTextUnread]}>{jumpLabel} ↓</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}

function Chat({ detail, pet, onReceive, onSent, onRetry, onClose }) {
  const insets = useSafeAreaInsets()
  const keyboardHeight = useKeyboardHeight()
  const keyboardOpen = keyboardHeight > 0
  const input = useRef(null)
  const { talk } = detail
  const lastId = talk?.at(-1)?.id

  // 열려 있는 동안 받은 말은 모두 읽은 것이다
  useEffect(() => markRead(detail), [detail])

  let body
  if (lastId) {
    body = (
      <>
        <ChatPet pet={pet} lastId={lastId} />
        <Messages detail={detail} keyboardOpen={keyboardOpen} />
      </>
    )
  } else if (talk) {
    body = (
      <View style={styles.center}>
        <CouplePet pet={pet} box={PET_BOX} size={PET_SIZE} />
        <Text style={styles.centerText}>이 질문으로 이야기 나눠 보세요</Text>
      </View>
    )
  } else {
    body = (
      <View style={styles.center}>
        <Text style={styles.centerText} accessibilityRole="alert">
          대화를 불러오지 못했어요
        </Text>
        <Pressable onPress={onRetry} accessibilityRole="button" style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
          <Text style={styles.retryText}>다시 받기</Text>
        </Pressable>
      </View>
    )
  }

  return (
    <Modal visible animationType="slide" statusBarTranslucent onRequestClose={onClose} onShow={() => setTimeout(() => input.current?.focus(), FOCUS_DELAY_MS)}>
      {/* 아이폰은 키보드 높이만큼 직접 비운다 */}
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: IOS ? keyboardHeight : 0 }]}>
        <KeyboardAvoidingView style={styles.flex} behavior="padding" enabled={!IOS}>
          <QuestionHeader no={detail.no} onBack={onClose} />
          <Text style={styles.question} numberOfLines={2} accessibilityRole="header" lineBreakStrategyIOS="hangul-word">
            {detail.content}
          </Text>
          <View style={styles.body}>{body}</View>
          <View style={[styles.footer, { paddingBottom: keyboardOpen ? 6 : Math.max(insets.bottom, 6) }]}>
            <MessageInput detail={detail} onReceive={onReceive} onSent={onSent} inputRef={input} />
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  )
}

/**
 * 질문 하나의 채팅 화면 (둘 다 답한 뒤). 글 질문과 사진 질문이 같이 쓴다. 보낸 말은 고치거나 지울 수 없다.
 * 새 말은 QuestionScreen이 받아서 detail.talk으로 넘겨준다.
 * @param {boolean} props.visible
 * @param {object} props.detail fetchQuestion 결과
 * @param {object|null} props.pet 우리 펫. 못 받았으면 null
 * @param {(talk: object[]) => void} props.onReceive 새로 받은 대화
 * @param {(message: object) => void} props.onSent 내가 방금 보낸 말
 * @param {() => void} props.onRetry 대화를 못 받았을 때 다시 받기
 */
export default function ChatScreen({ visible, ...props }) {
  return visible ? <Chat {...props} /> : null
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.white },
  question: { paddingBottom: 14, paddingHorizontal: 24, fontSize: 15, lineHeight: 22, color: colors.text, textAlign: 'center' },
  body: { flex: 1, backgroundColor: colors.primarySoft },
  petRow: { alignItems: 'center', paddingTop: 10, paddingBottom: 4 },
  list: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 12 },
  more: { alignSelf: 'center', minHeight: 36, justifyContent: 'center', marginTop: 4, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.white },
  moreText: { fontSize: 12, color: colors.primaryText },
  message: { marginVertical: 4 },
  date: { marginTop: 8, marginBottom: 12, fontSize: 11, color: colors.muted, textAlign: 'center' },
  jumpRow: { position: 'absolute', left: 0, right: 0, bottom: 10, alignItems: 'center' },
  jump: { ...floatShadow, minHeight: 34, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 17, backgroundColor: colors.white },
  jumpUnread: { backgroundColor: colors.primaryText },
  jumpText: { fontSize: 12, color: colors.primaryText },
  jumpTextUnread: { color: colors.white },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 24 },
  centerText: { fontSize: 14, lineHeight: 22, color: colors.text2, textAlign: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 22, backgroundColor: colors.text },
  retryText: { fontSize: 14, color: colors.white },
  pressed: { opacity: 0.7 },
  footer: { paddingTop: 6, paddingHorizontal: 20, backgroundColor: colors.white },
})
