import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import Heart from './Heart.js'
import QuestionNo from './QuestionNo.js'
import { CATEGORY_LABELS } from './questionText.js'

// 두 사람의 답 상태에 맞는 버튼과 갈 화면
function actionOf({ status, type, me, partner }) {
  if (status === 'BOTH') return { label: '둘의 답 보기', screen: 'BOTH' }
  if (!me.answered) return { label: type === 'PHOTO' ? '사진 올리러 가기' : '답하러 가기', screen: 'WRITE' }
  return partner.answered ? { label: '둘의 답 보기', screen: 'BOTH' } : { label: '내 답 보기', screen: 'MINE' }
}

function Answered({ person, color }) {
  return (
    <View style={styles.person}>
      <View style={[styles.personDot, { backgroundColor: color }]} />
      <Text style={styles.personText}>
        {person.nickname} <Text style={person.answered ? styles.done : styles.yet}>{person.answered ? '답함' : '아직'}</Text>
      </Text>
    </View>
  )
}

/**
 * 질문 카드. 평소에는 오늘의 질문이고, 요일 동그라미를 누르면 그날 질문이다.
 * @param {object|null} props.question fetchQnaHome의 today, 또는 history의 질문에 me·partner를 붙인 것. 보여 줄 질문이 없으면 null
 * @param {string} [props.emptyText] 질문이 없을 때의 안내
 * @param {boolean} [props.past] 오늘이 아닌 날의 질문인지
 * @param {(screen: 'WRITE'|'MINE'|'BOTH', question: object) => void} props.onOpen
 */
export default function TodayCard({ question, emptyText = '새 질문을 준비하고 있어요', past = false, onOpen }) {
  if (!question) {
    return (
      <View style={[styles.card, styles.empty]}>
        <Heart size={24} color={colors.primaryLine} />
        <Text style={styles.emptyText}>{emptyText}</Text>
      </View>
    )
  }

  const { label, screen } = actionOf(question)
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <QuestionNo no={question.no} />
        <View style={styles.category}>
          <Text style={styles.categoryText}>{CATEGORY_LABELS[question.category]}</Text>
        </View>
      </View>

      <Text style={styles.question} accessibilityRole="header" lineBreakStrategyIOS="hangul-word">
        {question.content}
      </Text>

      <View style={styles.people}>
        {question.me ? (
          <>
            <Answered person={question.me} color={colors.primary} />
            <Answered person={question.partner} color={colors.heart} />
          </>
        ) : (
          <View style={styles.person}>
            <Text style={[styles.personText, styles.done]}>둘 다 답함</Text>
          </View>
        )}
      </View>

      <Pressable onPress={() => onOpen(screen, question)} accessibilityRole="button" style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Text style={styles.buttonText}>{label}</Text>
      </Pressable>
      {screen === 'BOTH' && !past && <Text style={styles.next}>다음 질문은 내일 나와요</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { marginTop: 14, padding: 18, borderWidth: 1, borderColor: colors.line, borderRadius: 22, backgroundColor: colors.white },
  empty: { minHeight: 160, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyText: { fontSize: 15, color: colors.text2, textAlign: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  category: { minHeight: 26, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 13, backgroundColor: colors.primarySoft },
  categoryText: { fontSize: 11, color: colors.text },
  question: { marginTop: 12, fontSize: 21, lineHeight: 30, color: colors.text },
  people: { marginTop: 14, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  person: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, borderRadius: 15, backgroundColor: colors.lineSoft },
  personDot: { width: 8, height: 8, borderRadius: 4 },
  personText: { fontSize: 12, color: colors.text },
  yet: { color: colors.muted },
  done: { color: colors.primaryText },
  button: { marginTop: 14, minHeight: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text },
  pressed: { opacity: 0.8 },
  buttonText: { fontSize: 15, color: colors.white },
  next: { marginTop: 10, fontSize: 12, color: colors.muted, textAlign: 'center' },
})
