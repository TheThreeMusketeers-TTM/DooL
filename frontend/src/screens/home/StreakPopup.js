import { Modal, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import CoinIcon from '../../components/CoinIcon.js'
import { colors } from '../../theme/colors.js'
import { STREAK_DAYS, stampsOf } from '../../utils/reward.js'

export default function StreakPopup({ visible, streak, partnerName, onClose }) {
  if (!visible || !streak) return null
  const stamps = stampsOf(streak)
  const today = streak.week[streak.week.length - 1]

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="연속 달성 닫기" />
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.title}>{streak.streak > 0 ? `${streak.streak}일째 함께하는 중` : '오늘부터 시작해요'}</Text>
          <Text style={styles.sub}>
            {stamps === STREAK_DAYS
              ? `${STREAK_DAYS}일을 채워 ${streak.bonusCoins}코인을 받았어요!`
              : `${STREAK_DAYS - stamps}일 더 하면 ${streak.bonusCoins}코인`}
          </Text>

          <View style={styles.stamps}>
            {Array.from({ length: STREAK_DAYS }, (_, i) => {
              const filled = i < stamps
              return (
                <View key={i} style={[styles.stamp, filled && styles.filled]} accessibilityLabel={`${i + 1}일 ${filled ? '채움' : '비어 있음'}`}>
                  {i === STREAK_DAYS - 1 && !filled ? (
                    <CoinIcon size={16} />
                  ) : (
                    <Text style={[styles.stampText, filled && styles.filledText]}>{i + 1}</Text>
                  )}
                </View>
              )
            })}
          </View>

          <View style={styles.today}>
            {[['나', today.me], [partnerName, today.partner]].map(([name, done], i) => (
              <View key={i} style={styles.row}>
                <Text style={styles.name}>{name}의 오늘 미션</Text>
                <Text style={[styles.state, done && styles.done]}>{done ? '완료' : '아직'}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.note}>둘 다 끝내면 {streak.dailyCoins}코인, 하루라도 비면 처음부터 세요</Text>

          <Pressable onPress={onClose} style={styles.button} accessibilityRole="button">
            <Text style={styles.buttonText}>확인</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.4)' },
  card: { alignSelf: 'stretch', padding: 20, borderRadius: 20, backgroundColor: colors.white },
  title: { fontSize: 18, color: colors.text, textAlign: 'center' },
  sub: { marginTop: 6, fontSize: 13, color: colors.primaryText, textAlign: 'center' },
  stamps: { flexDirection: 'row', gap: 6, marginTop: 18 },
  stamp: { flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 999, borderWidth: 1.5, borderColor: colors.primaryLine },
  filled: { borderColor: colors.primary, backgroundColor: colors.primary },
  stampText: { fontSize: 13, color: colors.faint },
  filledText: { color: colors.white },
  today: { marginTop: 18, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.lineSoft },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
  name: { fontSize: 13, color: colors.text2 },
  state: { fontSize: 13, color: colors.muted },
  done: { color: colors.primaryText },
  note: { marginTop: 10, fontSize: 11, color: colors.muted, textAlign: 'center' },
  button: { marginTop: 16, alignItems: 'center', paddingVertical: 12, borderRadius: 12, backgroundColor: colors.primary },
  buttonText: { fontSize: 14, color: colors.white },
})
