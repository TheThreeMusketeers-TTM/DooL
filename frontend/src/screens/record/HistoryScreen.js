import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, FlatList, Modal, Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fetchHistory } from '../../api/qna.js'
import { Text } from '../../components/AppText.js'
import TabBar from '../../components/TabBar.js'
import { colors } from '../../theme/colors.js'
import CouplePet from './CouplePet.js'
import Heart from './Heart.js'
import PastMark from './PastMark.js'
import { QuestionHeader } from './QuestionHeader.js'
import QuestionScreen from './QuestionScreen.js'
import { CATEGORY_LABELS } from './questionText.js'

const FILTERS = [[null, '전체'], ...Object.entries(CATEGORY_LABELS)]
const PET_BOX = 80
const PET_SIZE = 72

function Row({ item, partnerName, onPress }) {
  const { no, content, category, type, status } = item
  const photo = type === 'PHOTO'
  const state = { BOTH: '둘 다 답함', ME_ONLY: '나만', PARTNER_ONLY: `${partnerName}만` }[status]
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${no}번, ${CATEGORY_LABELS[category]}, ${content}, ${state}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={styles.rowNo}>{no}</Text>
      <View style={styles.rowBody}>
        <Text style={styles.rowText} numberOfLines={1}>
          {content}
        </Text>
        <Text style={styles.rowCategory}>{CATEGORY_LABELS[category]}</Text>
      </View>
      {status !== 'BOTH' && <Text style={styles.rowState}>{state}</Text>}
      {(status === 'BOTH' || photo) && <PastMark photo={photo} />}
    </Pressable>
  )
}

function OpenHistory({ initial, today, pet, onClose, onPressTab }) {
  const insets = useSafeAreaInsets()
  const [history, setHistory] = useState(initial)
  const [category, setCategory] = useState(null)
  const [failed, setFailed] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [question, setQuestion] = useState(null) // 열어 둔 질문
  const latest = useRef(0) // 늦게 온 예전 응답은 버린다

  const load = useCallback(async () => {
    const turn = ++latest.current
    const next = await fetchHistory().catch(() => null)
    if (turn !== latest.current) return
    if (next) setHistory(next)
    setFailed(!next)
    setRefreshing(false)
  }, [])

  // 홈에서 받은 목록을 먼저 보여 주고, 앱으로 돌아오면 새로 받는다
  useEffect(() => {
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
  const closeQuestion = () => {
    setQuestion(null)
    load()
  }

  const items = category ? history.items.filter((it) => it.category === category) : history.items
  const partnerName = today?.partner.nickname ?? '짝꿍'

  return (
    <Modal visible animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <QuestionHeader title="지난 문답" onBack={onClose} />
        <View style={styles.top}>
          <View style={styles.count} accessible accessibilityLabel={`둘이 답한 질문 ${history.answeredTogetherCount}개`}>
            <Heart size={34} color={colors.primary} />
            <Text style={styles.countText} maxFontSizeMultiplier={1.2}>
              {history.answeredTogetherCount}
            </Text>
            <Text style={styles.countLabel}>둘이 답한 질문</Text>
          </View>
          <View style={styles.filters} accessibilityRole="tablist">
            {FILTERS.map(([key, label]) => {
              const on = key === category
              return (
                <Pressable
                  key={label}
                  onPress={() => setCategory(key)}
                  hitSlop={{ top: 5, bottom: 5 }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  style={[styles.filter, on && styles.filterOn]}
                >
                  <Text style={[styles.filterText, on && styles.filterTextOn]} maxFontSizeMultiplier={1.2}>
                    {label}
                  </Text>
                </Pressable>
              )
            })}
          </View>
          {failed && (
            <Text style={styles.notice} accessibilityRole="alert">
              새로 불러오지 못했어요. 아래로 당겨서 다시 시도해 주세요
            </Text>
          )}
        </View>
        {/* 고르는 것을 바꾸면 맨 위부터 보이게 새로 그린다 */}
        <FlatList
          key={category ?? 'ALL'}
          data={items}
          keyExtractor={(item) => String(item.coupleQuestionId)}
          renderItem={({ item }) => <Row item={item} partnerName={partnerName} onPress={() => setQuestion(item)} />}
          style={styles.flex}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <CouplePet pet={pet} box={PET_BOX} size={PET_SIZE} />
              <Text style={styles.emptyText}>{category ? `아직 답한 ${CATEGORY_LABELS[category]} 질문이 없어요` : '답한 질문이 여기에 쌓여요'}</Text>
            </View>
          }
        />
        <TabBar current="record" onPressTab={onPressTab} />

        <QuestionScreen
          visible={question !== null}
          question={question}
          pet={pet}
          isToday={question?.coupleQuestionId === today?.coupleQuestionId}
          onClose={closeQuestion}
          onPressTab={onPressTab}
        />
      </View>
    </Modal>
  )
}

/**
 * 지난 문답 전체. 최신순이고 카테고리로 거른다. 누르면 답 상태에 맞는 질문 화면이 열린다.
 * 크기와 간격은 디자인 "완전 최종 · 지난 문답"(390×844) 값이다.
 * @param {boolean} props.visible
 * @param {object} props.initial fetchQnaHome의 history. 열자마자 보여 준다
 * @param {object|null} props.today 오늘의 질문 (짝꿍 이름과 오늘 질문인지에 쓴다). 남은 질문이 없으면 null
 * @param {object|null} props.pet 우리 펫. 못 받았으면 null
 * @param {() => void} props.onClose 기록 탭 홈으로
 * @param {(tab: { key: string, label: string }) => void} props.onPressTab
 */
export default function HistoryScreen({ visible, ...props }) {
  return visible ? <OpenHistory {...props} /> : null
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.white },
  top: { paddingTop: 8, paddingHorizontal: 24, paddingBottom: 12 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  countText: { fontSize: 36, lineHeight: 44, color: colors.primaryText },
  countLabel: { marginLeft: 'auto', fontSize: 14, color: colors.text },
  filters: { marginTop: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: { minHeight: 34, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 17, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  filterOn: { borderColor: colors.text, backgroundColor: colors.text },
  filterText: { fontSize: 12, color: colors.text },
  filterTextOn: { color: colors.white },
  notice: { marginTop: 12, fontSize: 12, lineHeight: 18, color: colors.danger, textAlign: 'center' },
  list: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 16 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: 1, borderTopColor: colors.line },
  rowNo: { minWidth: 24, fontSize: 12, color: colors.muted },
  rowBody: { flex: 1, gap: 4 },
  rowText: { fontSize: 14, color: colors.text },
  rowCategory: { fontSize: 10, color: colors.muted },
  rowState: { fontSize: 11, color: colors.muted },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, borderTopWidth: 1, borderTopColor: colors.line },
  emptyText: { fontSize: 13, lineHeight: 20, color: colors.muted, textAlign: 'center' },
  pressed: { opacity: 0.7 },
})
