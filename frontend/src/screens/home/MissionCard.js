import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors } from '../../theme/colors.js'

// 하단 오늘의 미션 칸 (미션 내용 연결은 DL-14). 칸을 누르면 연속 달성을 본다
export default function MissionCard({ mission, streak, onPressStreak, onPressAction }) {
  return (
    <View style={styles.card}>
      <PixelIcon name="bang" width={30} />
      <Pressable onPress={onPressStreak} style={styles.texts} accessibilityRole="button" accessibilityLabel="연속 달성 보기">
        <View style={styles.labelRow}>
          <Text style={styles.label}>
            오늘의 미션 <Text style={styles.count}>{mission.done}/{mission.total}</Text>
          </Text>
          {streak > 0 && (
            <View style={styles.streak}>
              <Text style={styles.streakText}>{streak}일째 ›</Text>
            </View>
          )}
        </View>
        <Text style={styles.title} numberOfLines={1}>
          {mission.title}
        </Text>
      </Pressable>
      <Pressable onPress={onPressAction} style={styles.button} accessibilityRole="button" accessibilityLabel={`미션 ${mission.actionLabel}`}>
        <Text style={styles.buttonText}>{mission.actionLabel}</Text>
      </Pressable>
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
