import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, Image, Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { hasServer } from '../../api/client.js'
import { fetchHome } from '../../api/home.js'
import { fetchPet } from '../../api/pet.js'
import { canChangeFakeQna, fetchQnaHome, nextFakeQna } from '../../api/qna.js'
import { nextFakeTimelapse } from '../../api/timelapse.js'
import { Text } from '../../components/AppText.js'
import TabBar from '../../components/TabBar.js'
import { colors, floatShadow } from '../../theme/colors.js'
import { ddayCount, todayKST } from '../../utils/dday.js'
import { HOME_MOCK } from '../home/homeMock.js'
import { MODAL_CLOSE_MS } from '../notification/noticeContext.js'
import HistoryScreen from './HistoryScreen.js'
import QnaHome from './QnaHome.js'
import QuestionScreen from './QuestionScreen.js'
import TimelapseHome from './TimelapseHome.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

// 기록 탭. 위에서 문답 · 타임랩스를 바꾼다.

const SECTIONS = [
  { key: 'QNA', label: '문답' },
  { key: 'TIMELAPSE', label: '타임랩스' },
]
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const NOT_READY = '준비 중인 화면이에요'

// 'D+412  12.14 Mon'. 사귄 날을 정하지 않았거나 아직 못 받았으면 날짜만
function dateLine(startedOn) {
  const today = todayKST()
  const [, month, day] = today.split('-')
  const date = `${Number(month)}.${Number(day)} ${WEEKDAYS[new Date(`${today}T00:00:00Z`).getUTCDay()]}`
  return startedOn ? `D+${ddayCount(startedOn)}  ${date}` : date
}

/**
 * @param {boolean} [props.visible] 넘기면 모달로, 넘기지 않으면 그냥 화면으로 그린다 (캘린더 · 여행 화면과 같다)
 * @param {() => void} props.onClose 홈으로
 * @param {(tab: { key: string, label: string }) => void} [props.onPressTab] 아래 탭. 없으면 홈만 onClose로 간다
 * @param {object} [props.me] 홈이 가진 { name, character }. partner · pet · startedOn과 함께, 새로 받기 전까지 먼저 보여 준다
 * @param {object} [props.startQuestion] 열자마자 띄울 질문. 띄우면 onStarted를 부른다
 */
export default function RecordScreen({ visible, onClose, onPressTab, startQuestion, onStarted, ...given }) {
  const insets = useSafeAreaInsets()
  const open = visible !== false
  const [section, setSection] = useState('QNA')
  const [qna, setQna] = useState(null)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [question, setQuestion] = useState(null) // 열어 둔 질문
  const [historyOpen, setHistoryOpen] = useState(false)
  const [fetchedHome, setFetchedHome] = useState(null)
  const [fetchedPet, setFetchedPet] = useState(null)
  const [fakeTurn, setFakeTurn] = useState(0)
  const known = given.me || hasServer ? given : HOME_MOCK
  const { me = null, partner = null, startedOn = null } = fetchedHome ?? known
  const pet = fetchedPet ?? known.pet ?? null
  const latest = useRef(0) // 늦게 온 예전 응답은 버린다

  const load = useCallback(async () => {
    const turn = ++latest.current
    const current = () => turn === latest.current
    // 디데이와 펫은 꾸밈이라 못 받아도 문답은 그대로 보여 준다
    fetchHome()
      .then((home) => home && current() && setFetchedHome(home))
      .catch(() => {})
    fetchPet()
      .then((next) => next && current() && setFetchedPet(next))
      .catch(() => {})
    try {
      const next = await fetchQnaHome()
      if (!current()) return
      setQna(next)
      setError(null)
    } catch (e) {
      if (current()) setError(e)
    }
    if (current()) setRefreshing(false)
  }, [])

  // 열 때와 앱으로 돌아올 때 새로 받는다 (짝꿍이 그사이 답했을 수 있다)
  useEffect(() => {
    if (!open) return undefined
    load()
    const sub = AppState.addEventListener('change', (state) => state === 'active' && load())
    return () => {
      sub.remove()
      latest.current += 1
      setRefreshing(false)
      // 닫힌 사이 꾸미기 등에서 바뀔 수 있으니, 다시 열면 홈이 가진 최신 값부터 보여 준다
      setFetchedHome(null)
      setFetchedPet(null)
      setQuestion(null)
      setHistoryOpen(false)
    }
  }, [open, load])

  useEffect(() => {
    if (!open || !startQuestion) return undefined
    setSection('QNA')
    // 기록 탭 창이 다 뜬 뒤에 질문 창을 연다
    const timer = setTimeout(() => {
      setQuestion(startQuestion)
      onStarted?.()
    }, MODAL_CLOSE_MS)
    return () => clearTimeout(timer)
    // onStarted는 매번 새로 만들어져서 넣지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, startQuestion])

  const refresh = () => {
    setRefreshing(true)
    load()
  }
  const retry = () => {
    setError(null)
    load()
  }
  const changeFake = () => {
    if (section === 'TIMELAPSE') {
      nextFakeTimelapse()
      setFakeTurn(fakeTurn + 1)
      return
    }
    nextFakeQna()
    setQna(null)
    retry()
  }

  // 쓰기 · 내 답 · 둘의 답은 질문 화면 하나가 답 상태를 보고 고른다
  const openScreen = (screen, item) => {
    if (screen === 'HISTORY') setHistoryOpen(true)
    else setQuestion(item)
  }
  const backToHome = () => {
    setQuestion(null)
    setHistoryOpen(false)
    load()
  }

  const pressTab = (tab) => {
    if (onPressTab) onPressTab(tab)
    else if (tab.key === 'home') onClose?.()
    else if (tab.key !== 'record') showDialog(tab.label, NOT_READY)
  }

  // 질문 화면 · 지난 문답의 탭. 아직 없는 탭은 안내만 하고 그 화면에 그대로 둔다
  const pressInnerTab = (tab) => {
    if (tab.key === 'record') return backToHome()
    if (tab.key !== 'home' && !onPressTab) return pressTab(tab)
    backToHome()
    // 화면(Modal)을 닫으면서 바로 다른 화면을 열면 검은 화면이 남을 수 있어 닫힌 뒤에 간다. 홈은 닫기만 하면 된다
    if (tab.key === 'home') pressTab(tab)
    else setTimeout(() => pressTab(tab), MODAL_CLOSE_MS)
  }

  const date = <Text style={styles.date}>{dateLine(startedOn)}</Text>

  const body = (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Image source={require('../../../assets/logo.png')} style={styles.logo} accessibilityLabel="DooL" />
        {canChangeFakeQna ? (
          <Pressable onPress={changeFake} hitSlop={12} accessibilityLabel="가짜 상태 바꾸기">
            {date}
          </Pressable>
        ) : (
          date
        )}
      </View>

      <View style={styles.switch} accessibilityRole="tablist">
        {SECTIONS.map(({ key, label }) => {
          const on = key === section
          return (
            <Pressable
              key={key}
              onPress={() => setSection(key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.section, on && styles.sectionOn]}
            >
              <Text style={[styles.sectionText, on && styles.sectionTextOn]}>{label}</Text>
            </Pressable>
          )
        })}
      </View>

      <View style={styles.main}>
        {section === 'QNA' ? (
          <QnaHome qna={qna} pet={pet} error={error} refreshing={refreshing} onRefresh={refresh} onRetry={retry} onOpen={openScreen} />
        ) : (
          <TimelapseHome fakeTurn={fakeTurn} me={me} partner={partner} />
        )}
      </View>

      <TabBar current="record" onPressTab={pressTab} />

      <QuestionScreen
        visible={question !== null}
        question={question}
        pet={pet}
        isToday={question?.coupleQuestionId === qna?.today?.coupleQuestionId}
        onClose={backToHome}
        onPressTab={pressInnerTab}
      />
      <HistoryScreen visible={historyOpen} initial={qna?.history} today={qna?.today ?? null} pet={pet} onClose={backToHome} onPressTab={pressInnerTab} />
    </View>
  )

  if (visible === undefined) return body
  return (
    <Modal visible={visible} animationType="none" statusBarTranslucent onRequestClose={onClose}>
      {body}
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  logo: { width: 88, height: 22, resizeMode: 'contain' },
  date: { fontSize: 11, color: colors.muted },
  switch: { marginTop: 2, marginHorizontal: 20, flexDirection: 'row', gap: 4, padding: 4, borderRadius: 16, backgroundColor: colors.primarySoft },
  section: { flex: 1, minHeight: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sectionOn: { ...floatShadow, backgroundColor: colors.white },
  sectionText: { fontSize: 14, color: colors.muted },
  sectionTextOn: { color: colors.text },
  main: { flex: 1 },
})
