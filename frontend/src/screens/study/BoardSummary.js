import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { hoursMinutes } from '../../utils/studyTime.js'

const DAYS = ['월', '화', '수', '목', '금', '토', '일']
const HER = '#F2A3B8'
const HIM = '#9CC3EA'
const BAR_MAX_SECONDS = 4 * 3600

/** 코르크보드의 종이에 쓰는 이번 주 요약. scale은 도트 하나의 크기(dp) */
export default function BoardSummary({ board, names, scale, style, onPress }) {
  const k = scale / 2.93 // 시안(가로 375) 크기에 대한 비율
  const text = { fontSize: 11 * k }
  if (!board) return <View style={style} />

  const todayIndex = DAYS.findIndex((_, i) => dayOf(board.weekStart, i) === board.today)
  const max = Math.max(BAR_MAX_SECONDS, ...board.me.dailySeconds, ...board.partner.dailySeconds)
  const bar = (seconds, color) => <View style={{ width: 7 * k, height: (seconds / max) * 46 * k, backgroundColor: color }} />

  return (
    <Pressable onPress={onPress} style={[style, styles.paper, { padding: 6 * k }]} accessibilityRole="button" accessibilityLabel="이번 주 공부, 자세히 보기">
      <View style={styles.row}>
        <Text style={[styles.ink, text]}>이번 주 공부</Text>
        {board.me.streakDays > 0 && <Text style={[styles.accent, text]}>{board.me.streakDays}일 연속</Text>}
      </View>
      <View style={styles.row}>
        {[['me', HER], ['partner', HIM]].map(([who, color]) => (
          <View key={who} style={styles.legend}>
            <View style={{ width: 7 * k, height: 7 * k, backgroundColor: color }} />
            <Text style={[styles.ink, text]} numberOfLines={1}>
              {names[who]} {hoursMinutes(board[who].totalSeconds)}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.row}>
        {DAYS.map((day, i) => (
          <View key={day} style={styles.day}>
            <View style={[styles.bars, { height: 48 * k, width: 20 * k }]}>
              {bar(board.me.dailySeconds[i], HER)}
              {bar(board.partner.dailySeconds[i], HIM)}
            </View>
            <Text style={[i === todayIndex ? styles.accent : styles.faint, text]}>{day}</Text>
          </View>
        ))}
      </View>
      <View style={styles.row}>
        <Text style={[styles.faint, text]}>이번 주 내기</Text>
        <Text style={[styles.accent, styles.bet, text]} numberOfLines={1}>
          {board.bet ?? '아직 없어요'}
        </Text>
      </View>
    </Pressable>
  )
}

// 월요일('YYYY-MM-DD')에서 i일 뒤
function dayOf(weekStart, i) {
  const [y, m, d] = weekStart.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10)
}

const styles = StyleSheet.create({
  paper: { justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  day: { alignItems: 'center', gap: 2 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 1, borderBottomWidth: 1.5, borderBottomColor: '#D9D2E6' },
  ink: { color: '#4F4866' },
  faint: { color: '#8F87A3' },
  accent: { color: colors.primaryText },
  bet: { flexShrink: 1, marginLeft: 8 },
})
