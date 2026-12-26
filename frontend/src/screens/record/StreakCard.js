import { Animated, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { PixelPet } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { useReduceMotion } from '../../utils/useReduceMotion.js'
import { useWave } from '../../utils/useWave.js'
import Heart from './Heart.js'

const DAY_LABELS = ['월', '화', '수', '목', '금', '토', '일']
const DAY_HIT_SLOP = { top: 10, bottom: 12, left: 6, right: 6 }
const PET_SCALE = 2.6 // 20도트 → 52

// missed: 둘 다 답하지 못하고 지나간 날. 아직 오지 않은 날과 구분한다
// onPress가 없으면(아직 오지 않은 날) 누를 수 없다
function Day({ label, bothAnswered, today, missed, shown, onPress }) {
  const state = bothAnswered ? '둘 다 답함' : missed ? '같이 답하지 못함' : today ? '아직' : '아직 오지 않은 날'
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      hitSlop={DAY_HIT_SLOP}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${label}요일${today ? ' 오늘' : ''}, ${state}`}
      accessibilityState={{ selected: shown }}
      style={({ pressed }) => [styles.day, pressed && styles.pressed]}
    >
      {shown && <View style={styles.ring} />}
      <View style={[styles.dot, today && styles.dotToday, today && shown && styles.dotPlain, bothAnswered && styles.dotOn]}>
        {bothAnswered && <Heart size={11} color={colors.white} />}
        {missed && <View style={styles.dash} />}
      </View>
      <Text style={[styles.dayLabel, today && styles.dayToday]} maxFontSizeMultiplier={1.2}>
        {today ? '오늘' : label}
      </Text>
    </Pressable>
  )
}

/**
 * 연속 기록과 이번 주(월~일) 동그라미.
 * @param {{ streakDays: number, week: { date: string, bothAnswered: boolean, today: boolean }[] }} props.streak
 * @param {{ kind: string|null, level: number, accessory: string|null }|null} props.pet 못 받았으면 null (자리만 비워 둔다)
 * @param {string} props.shown 아래 카드에 보이는 날 'YYYY-MM-DD'. 동그라미에 테두리를 두른다
 * @param {(day: { date: string, bothAnswered: boolean, today: boolean }) => void} props.onPressDay 오늘까지의 동그라미를 눌렀을 때
 */
export default function StreakCard({ streak, pet, shown, onPressDay }) {
  const bob = useWave(1800, !useReduceMotion())
  const { streakDays, week } = streak
  const todayIndex = week.findIndex((d) => d.today)
  const count = week.filter((d) => d.bothAnswered).length
  const title = streakDays > 0 ? `같이 답한 지 ${streakDays}일째` : '오늘부터 같이 답해 봐요'

  return (
    <View style={styles.card}>
      <Animated.View style={[styles.pet, { transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }]}>
        {pet && <PixelPet pet={pet.kind} level={pet.level} accessory={pet.accessory} scale={PET_SCALE} />}
      </Animated.View>
      <View style={styles.body}>
        <View style={styles.head} accessible accessibilityLabel={`${title}, 이번 주 7일 중 ${count}일 같이 답했어요`}>
          <Text style={styles.title}>
            {streakDays > 0 ? (
              <>
                같이 답한 지 <Text style={styles.days}>{streakDays}일째</Text>
              </>
            ) : (
              title
            )}
          </Text>
          <Text style={styles.count}>이번 주 {count}/7</Text>
        </View>
        <View style={styles.week}>
          {week.map((d, i) => (
            <Day
              key={d.date}
              label={DAY_LABELS[i]}
              bothAnswered={d.bothAnswered}
              today={d.today}
              shown={d.date === shown}
              missed={i < todayIndex && !d.bothAnswered}
              onPress={i <= todayIndex ? () => onPressDay(d) : undefined}
            />
          ))}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 14,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
  },
  pet: { width: 52, height: 52 },
  body: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1, fontSize: 13, color: colors.text },
  days: { color: colors.primaryText },
  count: { fontSize: 10, color: colors.muted },
  week: { marginTop: 8, flexDirection: 'row', justifyContent: 'space-between' },
  day: { width: 24, alignItems: 'center', gap: 5 },
  dot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLine },
  // 하트가 있는 날은 바탕도 primary라, 동그라미 바깥에 조금 띄워 두른다
  ring: { position: 'absolute', top: -3, left: -1, width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.primary },
  dash: { width: 7, height: 1.5, backgroundColor: colors.primary },
  dotToday: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, backgroundColor: colors.white },
  dotPlain: { borderWidth: 0 }, // 보고 있는 날이면 점선 대신 바깥 테두리만
  dotOn: { borderWidth: 0, backgroundColor: colors.primary },
  dayLabel: { fontSize: 10, color: colors.muted },
  dayToday: { color: colors.primaryText },
  pressed: { opacity: 0.6 },
})
