import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fetchQuestion, fetchTalk, sendPoke } from '../../api/qna.js'
import { Text } from '../../components/AppText.js'
import TabBar from '../../components/TabBar.js'
import { colors } from '../../theme/colors.js'
import { authErrorMessage } from '../auth/authMessages.js'
import Answers from './Answers.js'
import ChatScreen from './ChatScreen.js'
import { QUESTION_TOP, QuestionHeader, QuestionTitle } from './QuestionHeader.js'
import { CATEGORY_LABELS } from './questionText.js'
import WriteAnswer from './WriteAnswer.js'
import WritePhoto from './WritePhoto.js'

const POLL_MS = 5000

// 대화는 지워지지 않으므로 늘 더하기만 한다. 늦게 온 예전 응답이 방금 보낸 말을 지우지 않는다
function mergeTalk(prev, next) {
  if (!prev || !next) return next ?? prev ?? null
  const known = new Set(prev.map((it) => it.id))
  const added = next.filter((it) => !known.has(it.id))
  return added.length ? [...prev, ...added].sort((a, b) => a.id - b.id) : prev
}

// 대화나 남은 콕 수만 못 받았으면(null) 전에 받은 것을 그대로 쓴다
function merge(prev, next) {
  if (!prev) return next
  return { ...next, talk: mergeTalk(prev.talk, next.talk), remainingPokes: next.remainingPokes ?? prev.remainingPokes }
}

function OpenQuestion({ question, pet, isToday, onClose, onPressTab }) {
  const insets = useSafeAreaInsets()
  const id = question.coupleQuestionId
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [editing, setEditing] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const latest = useRef(0) // 늦게 온 예전 응답은 버린다
  const back = useRef(null) // 쓰는 중이면 쓰기 화면의 뒤로 가기

  // 내가 방금 바꾼 것을 넣는다. 그 전에 보낸 새로 받기의 응답은 버린다
  const apply = (update) => {
    latest.current += 1
    setRefreshing(false)
    setError(null)
    setDetail(update)
  }

  const load = useCallback(async () => {
    const turn = ++latest.current
    try {
      const next = await fetchQuestion(id)
      if (turn !== latest.current) return
      setDetail((prev) => merge(prev, next))
      setError(null)
    } catch (e) {
      if (turn !== latest.current) return
      setError(e)
    }
    setRefreshing(false)
  }, [id])

  // 열 때와 앱으로 돌아올 때 새로 받는다 (짝꿍이 그사이 답했을 수 있다)
  useEffect(() => {
    load()
    const sub = AppState.addEventListener('change', (state) => state === 'active' && load())
    return () => {
      sub.remove()
      latest.current += 1
    }
  }, [load])

  const refresh = () => {
    setRefreshing(true)
    load()
  }

  const poke = async () => {
    try {
      const remainingPokes = await sendPoke(id)
      apply((prev) => ({ ...prev, remainingPokes }))
      return { sent: true }
    } catch (e) {
      if (e.code === 'POKE_LIMIT_EXCEEDED') apply((prev) => ({ ...prev, remainingPokes: 0 }))
      else if (e.code === 'PARTNER_ALREADY_ANSWERED') await load()
      else return { sent: false, error: authErrorMessage(e) }
      return { sent: false }
    }
  }

  // 새로 받은 대화. 달라진 게 없으면 다시 그리지 않는다
  const receiveTalk = useCallback((next) => {
    setDetail((prev) => {
      const talk = mergeTalk(prev.talk, next)
      return talk === prev.talk ? prev : { ...prev, talk }
    })
  }, [])

  // 대화를 못 받은 채로 보냈으면 내 말 하나만 전부인 것처럼 보이지 않게 통째로 다시 받는다
  const sentTalk = (message) => {
    if (detail.talk) receiveTalk([message])
    else load()
  }

  const writing = detail && (editing || !detail.me.answered)

  // 채팅 화면이나 채팅 줄이 보이는 동안만 새로 받는다. 짝꿍 말을 알려 주는 푸시가 아직 없다
  const chatting = Boolean(detail?.bothAnswered && !writing)
  const [firstId, secondId] = detail?.answerIds ?? []
  useEffect(() => {
    if (!chatting) return undefined
    const timer = setInterval(() => {
      if (AppState.currentState === 'background' || AppState.currentState === 'inactive') return
      fetchTalk([firstId, secondId])
        .then(receiveTalk)
        .catch(() => {})
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [chatting, firstId, secondId, receiveTalk])

  const Write = detail?.type === 'PHOTO' ? WritePhoto : WriteAnswer

  let body
  if (!detail) {
    body = (
      <View style={styles.flex}>
        <QuestionHeader no={question.no} onBack={onClose} />
        <View style={styles.loading}>
          <QuestionTitle caption={CATEGORY_LABELS[question.category]} content={question.content} date={question.date} />
          <View style={styles.center}>
            {error ? (
              <>
                <Text style={styles.centerText} accessibilityRole="alert">
                  {authErrorMessage(error)}
                </Text>
                <Pressable
                  onPress={() => {
                    setError(null)
                    load()
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
                >
                  <Text style={styles.retryText}>다시 시도</Text>
                </Pressable>
              </>
            ) : (
              <ActivityIndicator color={colors.primary} />
            )}
          </View>
        </View>
      </View>
    )
  } else if (writing) {
    body = (
      <Write
        detail={detail}
        pet={pet}
        backRef={back}
        onBack={editing ? () => setEditing(false) : onClose}
        onSaved={(next) => {
          apply((prev) => merge(prev, next))
          setEditing(false)
        }}
      />
    )
  } else {
    body = (
      <Answers
        detail={detail}
        pet={pet}
        isToday={isToday}
        failed={Boolean(error)}
        refreshing={refreshing}
        onRefresh={refresh}
        onBack={onClose}
        onEdit={() => setEditing(true)}
        onPoke={poke}
        onChat={() => setChatOpen(true)}
      />
    )
  }

  return (
    <Modal visible animationType="slide" statusBarTranslucent onRequestClose={() => (back.current ?? onClose)()}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        {body}
        {detail && !writing && <TabBar current="record" onPressTab={onPressTab} />}
        <ChatScreen visible={chatOpen && chatting} detail={detail} pet={pet} onReceive={receiveTalk} onSent={sentTalk} onRetry={load} onClose={() => setChatOpen(false)} />
      </View>
    </Modal>
  )
}

/**
 * 질문 하나. 답 상태를 보고 문답 쓰기 / 나만 답함 / 둘 다 답함을 보여 준다.
 * 사진 질문도 같은 화면이고 글 대신 사진을 보여 준다.
 * 크기와 간격은 디자인 "완전 최종 · 문답 쓰기 / 둘 다 답함 / 문답 짝꿍 기다림 / 사진 질문"(390×844) 값이다.
 * @param {boolean} props.visible
 * @param {{ coupleQuestionId: number, no: number, category: string, content: string }|null} props.question
 * @param {object|null} props.pet 우리 펫. 못 받았으면 null
 * @param {boolean} props.isToday 오늘의 질문인지
 * @param {() => void} props.onClose 기록 탭 홈으로
 * @param {(tab: { key: string, label: string }) => void} props.onPressTab
 */
export default function QuestionScreen({ visible, question, ...props }) {
  return visible ? <OpenQuestion key={question.coupleQuestionId} question={question} {...props} /> : null
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.white },
  loading: { flex: 1, paddingTop: QUESTION_TOP, paddingHorizontal: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  centerText: { fontSize: 14, lineHeight: 22, color: colors.text2, textAlign: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 22, backgroundColor: colors.text },
  retryText: { fontSize: 14, color: colors.white },
  pressed: { opacity: 0.7 },
})
