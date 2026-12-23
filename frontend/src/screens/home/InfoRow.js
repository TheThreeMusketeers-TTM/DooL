import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors } from '../../theme/colors.js'

// 디데이(큰 글씨, 아래에 디데이 이름. 누르면 디데이 화면. 사귄 날이 없으면 dday는 null) · 편지함(새 편지 수, 누르면 집 앞)
export default function InfoRow({ dday, title, newLetters, onPressDday, onPressLetters }) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onPressDday}
        hitSlop={6}
        style={styles.dday}
        accessibilityRole="button"
        accessibilityLabel={`${title} ${dday == null ? '사귄 날 입력' : `D+${dday}`}, 디데이와 기념일 보기`}
      >
        <Text style={styles.ddayText}>{dday == null ? 'D+?' : `D+${dday}`}</Text>
        {!!title && (
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
        )}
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
  dday: { alignItems: 'flex-start', gap: 2, flexShrink: 1, marginRight: 12 },
  ddayText: {
    fontSize: 32,
    lineHeight: 36,
    color: colors.primaryText,
    textShadowColor: colors.white,
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 0 },
  },
  title: {
    marginLeft: 1,
    fontSize: 13,
    color: colors.text2,
    // 방 그림 위에서도 읽히게 흰 번짐
    textShadowColor: colors.white,
    textShadowRadius: 4,
    textShadowOffset: { width: 0, height: 0 },
  },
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
  badgeText: { fontSize: 10, color: colors.white },
})
