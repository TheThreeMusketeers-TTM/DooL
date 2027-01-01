import { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { cartTotal } from '../../api/shop.js'
import { Text } from '../../components/AppText.js'
import CoinIcon from '../../components/CoinIcon.js'
import { colors } from '../../theme/colors.js'
import ItemPreview from './ItemPreview.js'
import { Price, SNACK_LIMIT_NOTE, Stepper, coinText } from './shopParts.js'

function Check({ checked, onPress, label }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={[styles.check, checked && styles.checkOn]} accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }}>
      {checked && <Text style={styles.checkMark}>✓</Text>}
    </Pressable>
  )
}

/**
 * 장바구니 화면. 상점 화면 위를 덮는다. 고른 상품만 사고, 산 뒤에는 boughtItems가 와서 구매 완료를 보여준다
 */
export default function CartPage({ lines, boughtItems, coins, snacks, buying, onQuantity, onRemove, onClose, onBuy, onCharge, onDecorate }) {
  const insets = useSafeAreaInsets()
  const [unchecked, setUnchecked] = useState([]) // 새로 담은 상품은 골라진 채로 시작한다
  const picked = lines.filter(({ item }) => !unchecked.includes(item.id))
  const all = lines.length > 0 && picked.length === lines.length
  const total = cartTotal(picked)
  const left = coins - total
  const lack = left < 0
  const toggle = (id) => setUnchecked((cur) => (cur.includes(id) ? cur.filter((it) => it !== id) : [...cur, id]))

  return (
    <View style={[styles.page, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{boughtItems ? '구매 완료' : '장바구니'}</Text>
        <Pressable onPress={buying ? undefined : onClose} hitSlop={10} style={styles.back} accessibilityRole="button" accessibilityLabel="뒤로">
          <Text style={styles.backText}>‹</Text>
        </Pressable>
      </View>

      {boughtItems ? (
        <>
          <ScrollView contentContainerStyle={styles.done}>
            <Text style={styles.doneTitle}>구매가 완료됐어요</Text>
            <View style={styles.doneList}>
              {boughtItems.map(({ item, quantity }) => (
                <View key={item.id} style={styles.doneItem}>
                  <View style={styles.art}>
                    <ItemPreview preview={item.preview} size={56} />
                  </View>
                  <Text style={styles.doneName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  {quantity > 1 && <Text style={styles.doneCount}>× {quantity}</Text>}
                </View>
              ))}
            </View>
          </ScrollView>
          <View style={[styles.buttons, { paddingBottom: 12 + insets.bottom }]}>
            <Pressable onPress={onClose} style={[styles.button, onDecorate ? styles.sub : styles.primary]} accessibilityRole="button">
              <Text style={onDecorate ? styles.subText : styles.primaryText}>계속 쇼핑하기</Text>
            </Pressable>
            {onDecorate && (
              <Pressable onPress={onDecorate} style={[styles.button, styles.primary]} accessibilityRole="button">
                <Text style={styles.primaryText}>꾸미러 가기</Text>
              </Pressable>
            )}
          </View>
        </>
      ) : lines.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>장바구니가 비어 있어요</Text>
          <Pressable onPress={onClose} style={styles.goShop} accessibilityRole="button">
            <Text style={styles.goShopText}>상품 보러 가기</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.selectBar}>
            <View style={styles.selectAll}>
              <Check checked={all} onPress={() => setUnchecked(all ? lines.map(({ item }) => item.id) : [])} label="전체 선택" />
              <Text style={styles.selectText}>
                전체 선택 ({picked.length}/{lines.length})
              </Text>
            </View>
            <Pressable onPress={() => onRemove(picked.map(({ item }) => item.id))} disabled={buying || picked.length === 0} hitSlop={8} accessibilityRole="button">
              <Text style={[styles.removeSelected, picked.length === 0 && styles.off]}>선택 삭제</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.list}>
            {lines.map(({ item, quantity }) => (
              <View key={item.id} style={styles.line}>
                <Check checked={!unchecked.includes(item.id)} onPress={() => toggle(item.id)} label={`${item.name} 선택`} />
                <View style={styles.art}>
                  <ItemPreview preview={item.preview} size={60} />
                </View>
                <View style={styles.info}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Pressable onPress={() => onRemove([item.id])} disabled={buying} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${item.name} 삭제`}>
                      <Text style={styles.removeText}>✕</Text>
                    </Pressable>
                  </View>
                  <Price price={item.price * quantity} size={15} />
                  <View style={styles.quantity}>
                    {item.snacks || item.consumable ? (
                      <Stepper value={quantity} onChange={(next) => onQuantity(item.id, next)} disabled={buying} />
                    ) : (
                      <Text style={styles.onlyOne}>수량 1개 · 한 번 사면 계속 써요</Text>
                    )}
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.summary}>
            <View style={styles.row}>
              <Text style={styles.label}>총 상품 금액</Text>
              <Price price={total} size={15} />
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>보유 코인</Text>
              <Text style={styles.value}>{coinText(coins)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>{lack ? '부족한 코인' : '구매 후 코인'}</Text>
              <Text style={[styles.value, lack && styles.lack]}>{coinText(Math.abs(left))}</Text>
            </View>
            {picked.some(({ item }) => item.snacks) && (
              <View style={styles.row}>
                <Text style={styles.label}>구매 후 간식</Text>
                <Text style={styles.value}>{snacks + picked.reduce((sum, { item, quantity }) => sum + (item.snacks ?? 0) * quantity, 0)}개</Text>
              </View>
            )}
            {picked.some(({ item }) => item.snacks) && <Text style={styles.note}>{SNACK_LIMIT_NOTE}</Text>}
          </View>
          <View style={[styles.buttons, { paddingBottom: 12 + insets.bottom }]}>
            {lack ? (
              <Pressable onPress={onCharge} style={[styles.button, styles.primary]} accessibilityRole="button">
                <Text style={styles.primaryText}>코인 충전하기</Text>
              </Pressable>
            ) : (
              <Pressable onPress={() => onBuy(picked)} disabled={buying || picked.length === 0} style={[styles.button, styles.primary, picked.length === 0 && styles.off]} accessibilityRole="button">
                {buying ? (
                  <ActivityIndicator color={colors.white} />
                ) : picked.length === 0 ? (
                  <Text style={styles.primaryText}>상품을 선택해 주세요</Text>
                ) : (
                  <View style={styles.buyLabel}>
                    <CoinIcon size={15} />
                    <Text style={styles.primaryText}>{coinText(total)} 구매하기</Text>
                  </View>
                )}
              </Pressable>
            )}
          </View>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  note: { paddingBottom: 6, fontSize: 11, color: colors.muted },
  page: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 10, elevation: 10, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 48, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  headerTitle: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: 16, color: colors.text },
  back: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 30, lineHeight: 32, color: colors.text },
  selectBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  selectAll: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  selectText: { fontSize: 13, color: colors.text },
  removeSelected: { fontSize: 13, color: colors.muted },
  check: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  checkOn: { borderColor: colors.primary, backgroundColor: colors.primary },
  checkMark: { fontSize: 12, lineHeight: 14, color: colors.white },
  list: { paddingHorizontal: 16 },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  art: { padding: 8, borderRadius: 12, backgroundColor: colors.primarySoft },
  info: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontSize: 14, color: colors.text },
  removeText: { fontSize: 14, color: colors.muted },
  quantity: { marginTop: 8, alignItems: 'flex-start' },
  onlyOne: { fontSize: 12, color: colors.muted },
  summary: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.lineSoft },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  label: { fontSize: 13, color: colors.muted },
  value: { fontSize: 15, color: colors.text },
  lack: { color: colors.danger },
  buttons: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  button: { flex: 1, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.primary },
  primaryText: { fontSize: 15, color: colors.white },
  sub: { backgroundColor: colors.primarySoft },
  subText: { fontSize: 15, color: colors.primaryText },
  off: { opacity: 0.4 },
  buyLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  emptyText: { fontSize: 14, color: colors.muted },
  goShop: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10, backgroundColor: colors.primarySoft },
  goShopText: { fontSize: 13, color: colors.primaryText },
  done: { alignItems: 'center', paddingHorizontal: 16, paddingTop: 40 },
  doneTitle: { fontSize: 18, color: colors.text },
  doneList: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 24 },
  doneItem: { width: 80, alignItems: 'center' },
  doneName: { marginTop: 6, fontSize: 12, color: colors.text },
  doneCount: { fontSize: 11, color: colors.muted },
})
