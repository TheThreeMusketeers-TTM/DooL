import { useContext, useState } from 'react'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import CoinIcon from '../../components/CoinIcon.js'
import LineIcon from '../../components/icons/LineIcon.js'
import { colors } from '../../theme/colors.js'
import NotificationPopup from '../notification/NotificationPopup.js'
import NotificationScreen from '../notification/NotificationScreen.js'
import { MODAL_CLOSE_MS, NoticeContext } from '../notification/noticeContext.js'

// 로고 · 보유 코인(+ 코인 구매) · 알림. 알림 창은 지금 화면 위에 뜬다
export default function TopBar({ coins, hasUnread, onPressCoin, onPressBuyCoin }) {
  const { onOpen, onUnread } = useContext(NoticeContext)
  const [notice, setNotice] = useState(null) // 'popup' | 'all' | null

  // 알림 창이 닫힌 뒤에 옮겨 간다
  const goTo = (item) => {
    setNotice(null)
    setTimeout(() => onOpen(item), MODAL_CLOSE_MS)
  }

  return (
    <View style={styles.bar}>
      <Image source={require('../../../assets/logo.png')} style={styles.logo} accessibilityLabel="DooL" />

      <View style={styles.right}>
        <View style={styles.coin}>
          <Pressable onPress={onPressCoin} hitSlop={6} style={styles.coinMain} accessibilityRole="button" accessibilityLabel={`코인 ${coins}개, 상점으로`}>
            <CoinIcon size={14} />
            <Text style={styles.coinText}>{coins.toLocaleString('ko-KR')}</Text>
          </Pressable>
          <Pressable onPress={onPressBuyCoin} hitSlop={8} style={styles.plus} accessibilityRole="button" accessibilityLabel="코인 구매">
            <Text style={styles.plusText}>+</Text>
          </Pressable>
        </View>

        <Pressable onPress={() => setNotice('popup')} hitSlop={6} style={styles.bell} accessibilityRole="button" accessibilityLabel="알림">
          <LineIcon name="bell" size={22} color={colors.text2} />
          {hasUnread && <View style={styles.dot} />}
        </Pressable>
        <NotificationPopup visible={notice === 'popup'} onOpen={goTo} onSeeAll={() => setNotice('all')} onClose={() => setNotice(null)} />
        <NotificationScreen visible={notice === 'all'} onUnread={onUnread} onOpen={goTo} onClose={() => setNotice(null)} />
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
