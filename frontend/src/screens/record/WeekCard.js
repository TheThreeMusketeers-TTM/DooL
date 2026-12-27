import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { clipLength } from './clipGroups.js'

const WIDE_GAP_MAX = 20 // 막대가 이보다 많으면 사이를 좁힌다

/**
 * 이번 주 몰아보기 카드. 클립마다 찍은 사람 색 막대 하나.
 * @param {{ count: number, totalSeconds: number, clips: object[] }|null} props.week 못 받았으면 null
 * @param {() => void} props.onPress
 */
export default function WeekCard({ week, onPress }) {
  const empty = !week?.count // 이번 주 클립이 없어도 열 수 있다 (안내와 찍기 버튼이 있다). 못 받았을 때만 막는다
  return (
    <Pressable
      onPress={onPress}
      disabled={!week}
      accessibilityRole="button"
      accessibilityLabel={empty ? '이번 주 몰아보기, 아직 없음' : `이번 주 몰아보기, 클립 ${week.count}개, ${Math.round(week.totalSeconds)}초`}
      accessibilityState={{ disabled: !week }}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.play, empty && styles.playOff]}>
        <Svg width={14} height={14} viewBox="0 0 24 24">
          <Path d="M7 4.5v15l12-7.5z" fill={colors.white} />
        </Svg>
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>이번 주 몰아보기</Text>
        {empty ? (
          <Text style={styles.empty}>{week ? '이번 주에 찍은 클립이 여기에 모여요' : '불러오지 못했어요. 아래로 당겨 주세요'}</Text>
        ) : (
          <View style={[styles.bars, { gap: week.count > WIDE_GAP_MAX ? 1 : 3 }]}>
            {week.clips.map((clip) => (
              <View key={clip.id} style={[styles.bar, { backgroundColor: clip.mine ? colors.primary : colors.heart }]} />
            ))}
          </View>
        )}
      </View>
      {!empty && <Text style={styles.length}>{clipLength(week.totalSeconds)}</Text>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  play: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text },
  playOff: { backgroundColor: colors.border },
  body: { flex: 1 },
  title: { fontSize: 14, color: colors.text },
  empty: { marginTop: 5, fontSize: 11, lineHeight: 16, color: colors.muted },
  bars: { marginTop: 8, flexDirection: 'row' },
  bar: { flex: 1, height: 4, borderRadius: 2 },
  length: { fontSize: 11, color: colors.muted },
  pressed: { opacity: 0.7 },
})
