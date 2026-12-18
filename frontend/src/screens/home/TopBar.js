import { Image, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import LineIcon from '../../components/icons/LineIcon.js'
import { colors } from '../../theme/colors.js'

// 로고 · 보유 코인(+ 코인 구매) · 알림
export default function TopBar({ coins, hasUnread, onPressCoin, onPressBuyCoin, onPressNotifications }) {
  return (
    <View style={styles.bar}>
      <Image source={require('../../../assets/logo.png')} style={styles.logo} accessibilityLabel="DooL" />

      <View style={styles.right}>
        <View style={styles.coin}>
          <Pressable onPress={onPressCoin} hitSlop={6} style={styles.coinMain} accessibilityRole="button" accessibilityLabel={`코인 ${coins}개, 상점으로`}>
            <View style={styles.coinIcon} />
            <Text style={styles.coinText}>{coins.toLocaleString('ko-KR')}</Text>
          </Pressable>
          <Pressable onPress={onPressBuyCoin} hitSlop={8} style={styles.plus} accessibilityRole="button" accessibilityLabel="코인 구매">
            <Text style={styles.plusText}>+</Text>
          </Pressable>
        </View>

        <Pressable onPress={onPressNotifications} hitSlop={6} style={styles.bell} accessibilityRole="button" accessibilityLabel="알림">
          <LineIcon name="bell" size={22} color={colors.text2} />
          {hasUnread && <View style={styles.dot} />}
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    height: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
  },
  // logo.png는 1100×274
  logo: { width: 88, height: 22, resizeMode: 'contain' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  coin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingLeft: 7,
    paddingRight: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  coinMain: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  coinIcon: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.coin,
    borderBottomWidth: 2,
    borderBottomColor: colors.coinShadow,
  },
  coinText: { fontSize: 13, color: colors.text },
  plus: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusText: { fontSize: 13, lineHeight: 15, color: colors.white },
  bell: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: 4,
    right: 5,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
})
