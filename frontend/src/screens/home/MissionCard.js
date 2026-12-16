import { Pressable, StyleSheet, Text, View } from 'react-native'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors } from '../../theme/colors.js'

// 하단 오늘의 미션 칸 (미션 내용 연결은 DL-14)
export default function MissionCard({ mission, onPressAction }) {
  return (
    <View style={styles.card}>
      <PixelIcon name="bang" width={30} />
      <View style={styles.texts}>
        <Text style={styles.label}>
          오늘의 미션 <Text style={styles.count}>{mission.done}/{mission.total}</Text>
        </Text>
        <Text style={styles.title} numberOfLines={1}>
          {mission.title}
        </Text>
      </View>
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
  label: { fontSize: 11, fontWeight: '800', color: colors.primaryText },
  count: { color: colors.muted, fontWeight: '700' },
  title: { marginTop: 3, fontSize: 14, fontWeight: '800', color: colors.text },
  button: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.primary },
  buttonText: { fontSize: 13, fontWeight: '800', color: colors.white },
})
