import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, AppState, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fetchTalk } from '../../api/qna.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { todayKST } from '../../utils/dday.js'
import { monthDay } from '../outside/letterDate.js'
import Bubble from './Bubble.js'
import CouplePet from './CouplePet.js'
import MessageInput from './MessageInput.js'
import { QuestionHeader } from './QuestionHeader.js'
import { useKeyboardHeight } from './useKeyboardHeight.js'

const IOS = Platform.OS === 'ios'
const PET_BOX = 80
const PET_SIZE = 72
const POLL_MS = 5000
const FOCUS_DELAY_MS = 100 // 안드로이드는 창이 뜨자마자 부르면 키보드가 안 올라올 때가 있다

const dateLabel = (time) => (time.slice(0, 4) === todayKST().slice(0, 4) ? monthDay(time) : `${Number(time.slice(0, 4))}년 ${monthDay(time)}`)

function Talk({ detail, pet, answerId, onReceive, onSent, onClose }) {
  const insets = useSafeAreaInsets()
  const keyboardHeight = useKeyboardHeight()
  const keyboardOpen = keyboardHeight > 0
  const list = useRef(null)
  const { me, partner } = detail
  const talk = detail.talks[answerId] ?? null // 못 받았으면 null
  const [failed, setFailed] = useState(false)
  const input = useRef(null)
  const about = answerId === me.answer.id ? '내 답에 대한 대화' : `${partner.nickname}의 답에 대한 대화`

  const receive = useCallback(
    () =>
      fetchTalk(answerId)
        .then((next) => onReceive(answerId, next))
        .catch(() => setFailed(true)),
    [answerId, onReceive],
  )

  // 열려 있는 동안만 새로 받는다. 짝꿍 말을 알려 주는 푸시가 아직 없다
  useEffect(() => {
    receive()
    const timer = setInterval(() => {
      if (AppState.currentState !== 'background' && AppState.currentState !== 'inactive') receive()
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [receive])

  // 키보드가 올라오면 마지막 말이 입력칸 바로 위에 보이게
  useEffect(() => {
    if (keyboardOpen) list.current?.scrollToOffset({ offset: 0, animated: false })
  }, [keyboardOpen])

  // 최신순(뒤집힌 목록)으로 넣고, 날짜가 바뀌는 첫 말에 날짜를 붙인다
  const messages = useMemo(
    () =>
      (talk ?? [])
        .map((message, i) => ({ message, date: talk[i - 1]?.createdAt.slice(0, 10) === message.createdAt.slice(0, 10) ? null : dateLabel(message.createdAt) }))
        .reverse(),
    [talk],
  )

  return (
    <Modal visible animationType="slide" statusBarTranslucent onRequestClose={onClose} onShow={() => setTimeout(() => input.current?.focus(), FOCUS_DELAY_MS)}>
      {/* 아이폰은 창이 열리자마자 키보드를 띄우면 KeyboardAvoidingView가 자리를 못 비울 때가 있어, 키보드 높이만큼 직접 비운다 */}
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: IOS ? keyboardHeight : 0 }]}>
        <KeyboardAvoidingView style={styles.flex} behavior="padding" enabled={!IOS}>
          <QuestionHeader no={detail.no} onBack={onClose} />
          <Text style={styles.question} numberOfLines={2} accessibilityRole="header" lineBreakStrategyIOS="hangul-word">
            {detail.content}
          </Text>
          <Text style={styles.about}>{about}</Text>
          {talk === null ? (
            <View style={styles.center}>
              {failed ? (
                <>
                  <Text style={styles.centerText} accessibilityRole="alert">
                    댓글을 불러오지 못했어요
                  </Text>
                  <Pressable
                    onPress={() => {
                      setFailed(false)
                      receive()
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
                  >
                    <Text style={styles.retryText}>다시 받기</Text>
                  </Pressable>
                </>
              ) : (
                <ActivityIndicator color={colors.primary} />
              )}
            </View>
          ) : talk.length === 0 ? (
            <View style={styles.center}>
              <CouplePet pet={pet} box={PET_BOX} size={PET_SIZE} />
              <Text style={styles.centerText}>이 질문으로 이야기 나눠 보세요</Text>
            </View>
          ) : (
            <FlatList
              ref={list}
              inverted
              data={messages}
              keyExtractor={({ message }) => String(message.id)}
              renderItem={({ item: { message, date } }) => {
                const mine = message.userId === me.userId
                return (
                  <View style={styles.message}>
                    {date && <Text style={styles.date}>{date}</Text>}
                    <Bubble content={message.content} mine={mine} name={mine ? me.nickname : partner.nickname} time={message.createdAt.slice(11, 16)} />
                  </View>
                )
              }}
              keyboardShouldPersistTaps="handled"
              style={styles.body}
              contentContainerStyle={styles.list}
            />
          )}
          <View style={[styles.footer, { paddingBottom: keyboardOpen ? 6 : Math.max(insets.bottom, 6) }]}>
            <MessageInput
              answerId={answerId}
              me={me}
              talk={talk}
              onReceive={onReceive}
              onSent={onSent}
              inputRef={input}
              onDone={() => list.current?.scrollToOffset({ offset: 0 })}
            />
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  )
}

/**
 * 답 하나의 대화창 (둘 다 답한 뒤). 고치거나 지울 수 없다.
 * @param {number|null} props.answerId 대화를 볼 답. null이면 닫혀 있다
 * @param {object} props.detail fetchQuestion 결과
 * @param {object|null} props.pet 대화가 없을 때 보일 우리 펫. 못 받았으면 null
 * @param {(answerId: number, talk: object[]) => void} props.onReceive 새로 받은 대화
 * @param {(answerId: number, message: object) => void} props.onSent 내가 방금 보낸 말
 */
export default function TalkScreen({ answerId, ...props }) {
  return answerId === null ? null : <Talk answerId={answerId} {...props} />
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.white },
  question: { paddingHorizontal: 24, fontSize: 15, lineHeight: 22, color: colors.text, textAlign: 'center' },
  about: { paddingTop: 4, paddingBottom: 14, paddingHorizontal: 24, fontSize: 11, lineHeight: 16, color: colors.muted, textAlign: 'center' },
  body: { flex: 1, backgroundColor: colors.primarySoft },
  // 목록이 뒤집혀 있어서 flex-end가 위쪽이다. 말이 적으면 위에서부터 채운다
  list: { flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 16, paddingVertical: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 24, backgroundColor: colors.primarySoft },
  centerText: { fontSize: 14, lineHeight: 22, color: colors.text2, textAlign: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 22, backgroundColor: colors.text },
  retryText: { fontSize: 14, color: colors.white },
  pressed: { opacity: 0.7 },
  message: { marginVertical: 4 },
  date: { marginTop: 8, marginBottom: 12, fontSize: 11, color: colors.muted, textAlign: 'center' },
  footer: { paddingTop: 6, paddingHorizontal: 20, backgroundColor: colors.white },
})
