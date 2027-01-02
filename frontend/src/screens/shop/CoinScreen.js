import { useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { COIN_PRODUCTS, ShopError, buyCoins } from '../../api/shop.js'
import CoinIcon from '../../components/CoinIcon.js'
import { colors } from '../../theme/colors.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const coinText = (n) => n.toLocaleString('ko-KR')

function ProductRow({ product, busy, onPress }) {
  const total = product.coins + product.bonus
  return (
    <Pressable
      onPress={onPress}
      disabled={!!busy}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${total}코인, ${product.priceLabel}`}
    >
      <View style={styles.rowCoin}>
        <CoinIcon size={22} />
      </View>
      <View style={styles.rowText}>
        <View style={styles.rowTitleLine}>
          <Text style={styles.rowTitle}>{coinText(product.coins)} 코인</Text>
          {product.badge && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{product.badge}</Text>
            </View>
          )}
        </View>
        {product.bonus > 0 && <Text style={styles.bonus}>+{coinText(product.bonus)} 더 줘요</Text>}
      </View>
      <View style={styles.priceButton}>
        {busy === product.id ? <ActivityIndicator size="small" color={colors.primaryText} /> : <Text style={styles.priceText}>{product.priceLabel}</Text>}
      </View>
    </Pressable>
  )
}

/**
 * 코인 충전 화면. 상단바 '+', 상점 지갑, 상점에서 코인이 모자랄 때 열린다.
 * 지금은 실제 결제를 하지 않는다 (DL-25 인앱 결제 연결에서 붙인다).
 * 충전이 끝나면 onChange({ coins })로 바뀐 코인을 알려준다.
 */
export default function CoinScreen({ visible, coins, onChange, onClose }) {
  const insets = useSafeAreaInsets()
  const [busy, setBusy] = useState(null) // 결제 중인 상품 id

  const charge = async (product) => {
    setBusy(product.id)
    try {
      const result = await buyCoins(product, coins)
      onChange({ coins: result.coins })
      showDialog('충전했어요', `${coinText(result.added)}코인이 들어왔어요.`)
    } catch (e) {
      if (e instanceof ShopError && e.code === 'PURCHASE_CANCELLED') return
      if (e instanceof ShopError && e.code === 'NOT_READY') return showDialog('코인 충전은 준비 중이에요')
      showDialog('충전하지 못했어요', '결제가 되지 않았어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setBusy(null)
    }
  }

  const confirm = (product) => {
    const total = product.coins + product.bonus
    showDialog(`${coinText(total)}코인을 충전할까요?`, `${product.priceLabel}이 결제돼요.\n(지금은 테스트라 실제로 결제되지 않아요)`, [
      { text: '취소', style: 'cancel' },
      { text: '충전하기', onPress: () => charge(product) },
    ])
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerButton} accessibilityRole="button" accessibilityLabel="뒤로">
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>코인 충전</Text>
          <View style={styles.headerButton} />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}>
          <View style={styles.hero}>
            <Text style={styles.heroLabel}>가진 코인</Text>
            <View style={styles.heroCoins}>
              <CoinIcon size={26} />
              <Text style={styles.heroText}>{coinText(coins)}</Text>
            </View>
          </View>

          <View style={styles.list}>
            {COIN_PRODUCTS.map((product) => (
              <ProductRow key={product.id} product={product} busy={busy} onPress={() => confirm(product)} />
            ))}
          </View>

          <Text style={styles.note}>
            코인은 상점에서 아이템과 펫 간식을 살 때 써요.{'\n'}오늘의 질문에 둘 다 답하면 코인을 받을 수도 있어요.
          </Text>
        </ScrollView>
      </View>
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, height: 48 },
  headerButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 30, lineHeight: 32, color: colors.text },
  headerTitle: { fontSize: 16, color: colors.text },

  hero: { alignItems: 'center', paddingVertical: 28, backgroundColor: colors.primarySoft },
  heroLabel: { fontSize: 13, color: colors.text2 },
  heroCoins: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  heroText: { fontSize: 34, lineHeight: 40, color: colors.text },

  list: { paddingHorizontal: 16, paddingTop: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  pressed: { opacity: 0.6 },
  rowCoin: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF6DD' },
  rowText: { flex: 1, gap: 3 },
  rowTitleLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowTitle: { fontSize: 16, color: colors.text },
  badge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, backgroundColor: colors.heart },
  badgeText: { fontSize: 10, color: colors.white },
  bonus: { fontSize: 12, color: colors.primaryText },
  priceButton: { minWidth: 84, height: 36, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  priceText: { fontSize: 14, color: colors.primaryText },

  note: { marginTop: 20, marginHorizontal: 20, fontSize: 12, lineHeight: 18, color: colors.faint },
})
