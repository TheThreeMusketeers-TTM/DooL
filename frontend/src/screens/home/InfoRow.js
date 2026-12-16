import { Pressable, StyleSheet, Text, View } from 'react-native'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors, floatShadow } from '../../theme/colors.js'

// 디데이(누르면 수정) · 편지함(새 편지 수, 누르면 집 앞)
export default function InfoRow({ dday, myName, partnerName, newLetters, onPressDday, onPressLetters }) {
  return (
    <View style={styles.row}>
      <Pressable onPress={onPressDday} style={styles.dday} accessibilityRole="button" accessibilityLabel={`D+${dday}, 사귄 날 수정`}>
        <Text style={styles.ddayNum}>D+{dday}</Text>
        <Text style={styles.names}>
          {myName} <Text style={styles.heart}>♥</Text> {partnerName}
        </Text>
      </Pressable>

      <Pressable onPress={onPressLetters} hitSlop={6} style={styles.letter} accessibilityRole="button" accessibilityLabel={`편지함, 새 편지 ${newLetters}통`}>
        <PixelIcon name="mail" width={35} />
        {newLetters > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{newLetters > 99 ? '99+' : newLetters}</Text>
          </View>
        )}
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  dday: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.94)',
    ...floatShadow,
  },
  ddayNum: { fontSize: 18, fontWeight: '800', color: colors.primaryText },
  names: { fontSize: 12, fontWeight: '600', color: colors.muted },
  heart: { color: colors.heart },
  letter: {
    shadowColor: '#3C325A',
    shadowOpacity: 0.18,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -7,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 999,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, fontWeight: '800', color: colors.white },
})
