import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors } from '../../theme/colors.js'

// 오늘의 질문 → 칸에 쓸 글과 버튼. 사진 질문인 날은 '사진 미션'이라고 부른다
function viewOf(question) {
  if (!question) return { label: '오늘의 질문', title: question === null ? '새 질문을 준비하고 있어요' : '질문을 불러오고 있어요' }
  const { type, content, me, partner } = question
  const photo = type === 'PHOTO'
  let action = photo ? '사진 올리기' : '답하기'
  if (me.answered) action = partner.answered ? '답 보기' : '내 답 보기'
  return {
    label: photo ? '오늘의 사진 미션' : '오늘의 질문',
    count: `${Number(me.answered) + Number(partner.answered)}/2`,
    title: content,
    action,
  }
}

// 하단 오늘의 질문 칸. 글을 누르면 연속 달성을 본다
export default function MissionCard({ question, streak, onPressStreak, onPressAction }) {
  const { label, count, title, action } = viewOf(question)
  return (
    <View style={styles.card}>
      <PixelIcon name="bang" width={30} />
      <Pressable onPress={onPressStreak} style={styles.texts} accessibilityRole="button" accessibilityLabel="연속 달성 보기">
        <View style={styles.labelRow}>
          <Text style={styles.label}>
            {label} <Text style={styles.count}>{count}</Text>
          </Text>
          {streak > 0 && (
            <View style={styles.streak}>
              <Text style={styles.streakText}>{streak}일째 ›</Text>
            </View>
          )}
        </View>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </Pressable>
      {action && (
        <Pressable onPress={onPressAction} style={styles.button} accessibilityRole="button" accessibilityLabel={action}>
          <Text style={styles.buttonText}>{action}</Text>
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 11,
    paddingLeft: 13,
    paddingRight: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.97)',
    shadowColor: '#000',
    shadowOpacity: 0.09,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  texts: { flex: 1, minWidth: 0 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontSize: 11, color: colors.primaryText },
  streak: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, backgroundColor: colors.primarySoft },
  streakText: { fontSize: 10, color: colors.primaryText },
  count: { color: colors.muted },
  title: { marginTop: 3, fontSize: 14, color: colors.text },
  button: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.primary },
  buttonText: { fontSize: 13, color: colors.white },
})
