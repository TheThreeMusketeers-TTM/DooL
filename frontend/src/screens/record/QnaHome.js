import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { authErrorMessage } from '../auth/authMessages.js'
import Heart from './Heart.js'
import StreakCard from './StreakCard.js'
import TodayCard from './TodayCard.js'

const PREVIEW_COUNT = 4

function PastRow({ item, onPress }) {
  const photo = item.type === 'PHOTO'
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.no}번 ${photo ? '사진 질문 ' : ''}${item.content}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={styles.rowNo}>{item.no}</Text>
      <Text style={styles.rowText} numberOfLines={1}>
        {item.content}
      </Text>
      {photo ? <Text style={styles.photo}>사진</Text> : <Heart size={13} color={colors.heart} />}
    </Pressable>
  )
}

/**
 * 기록 탭의 "문답" (우리 문답). 크기와 간격은 디자인 "완전 최종 · 우리 문답"(390×844) 값이다.
 * @param {object|null} props.qna fetchQnaHome 결과. 아직 받는 중이면 null
 * @param {object|null} props.pet
 * @param {Error|null} props.error 마지막으로 받을 때 난 오류. 이미 받은 내용이 있으면 그대로 두고 안내만 한다
 * @param {boolean} props.refreshing 당겨서 새로 받는 중
 * @param {(screen: 'WRITE'|'MINE'|'BOTH'|'HISTORY', question?: object) => void} props.onOpen
 */
export default function QnaHome({ qna, pet, error, refreshing, onRefresh, onRetry, onOpen }) {
  if (!qna) {
    return (
      <View style={styles.center}>
        {error ? (
          <>
            <Text style={styles.centerText} accessibilityRole="alert">
              {authErrorMessage(error)}
            </Text>
            <Pressable onPress={onRetry} accessibilityRole="button" style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
              <Text style={styles.retryText}>다시 시도</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </View>
    )
  }

  const { today, streak, history } = qna
  // 둘 다 답할 때까지 새 질문이 없으므로, 오늘 질문을 빼면 모두 둘 다 답한 질문이다
  const past = history.items.filter((item) => item.coupleQuestionId !== today?.coupleQuestionId).slice(0, PREVIEW_COUNT)

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
    >
      {error && (
        <Text style={styles.notice} accessibilityRole="alert">
          새로 불러오지 못했어요. 아래로 당겨서 다시 시도해 주세요
        </Text>
      )}
      <StreakCard streak={streak} pet={pet} />
      <TodayCard question={today} onOpen={onOpen} />

      <View style={styles.pastHead}>
        <Text style={styles.pastTitle}>지난 문답</Text>
        {history.answeredTogetherCount > 0 && (
          <Pressable onPress={() => onOpen('HISTORY')} hitSlop={8} accessibilityRole="button" accessibilityLabel={`지난 문답 전체 ${history.answeredTogetherCount}개 보기`}>
            <Text style={styles.all}>전체 {history.answeredTogetherCount} →</Text>
          </Pressable>
        )}
      </View>
      {past.length > 0 ? (
        past.map((item) => <PastRow key={item.coupleQuestionId} item={item} onPress={() => onOpen('BOTH', item)} />)
      ) : (
        <View style={styles.pastEmpty}>
          <Text style={styles.pastEmptyText}>둘 다 답한 질문이 여기에 쌓여요</Text>
        </View>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 24 },
  centerText: { fontSize: 14, lineHeight: 22, color: colors.text2, textAlign: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 22, backgroundColor: colors.text },
  retryText: { fontSize: 14, color: colors.white },
  notice: { marginTop: 12, fontSize: 12, lineHeight: 18, color: colors.danger, textAlign: 'center' },
  pastHead: { marginTop: 20, minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pastTitle: { fontSize: 11, color: colors.muted },
  all: { fontSize: 11, color: colors.text },
  row: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: colors.line },
  rowNo: { fontSize: 12, color: colors.muted },
  rowText: { flex: 1, fontSize: 14, color: colors.text },
  photo: { fontSize: 10, color: colors.heart },
  pastEmpty: { minHeight: 80, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderTopColor: colors.line },
  pastEmptyText: { fontSize: 13, color: colors.muted, textAlign: 'center' },
  pressed: { opacity: 0.7 },
})
