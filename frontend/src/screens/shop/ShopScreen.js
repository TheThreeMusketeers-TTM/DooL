import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Animated, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Text } from '../../components/AppText.js'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { SHOP_SORTS, SHOP_SUBTABS, SHOP_TABS, ShopError, fetchShopItems, fetchWallet, purchaseItem, shopItemsFor } from '../../api/shop.js'
import CoinIcon from '../../components/CoinIcon.js'
import { colors } from '../../theme/colors.js'
import { MODAL_CLOSE_MS } from '../notification/noticeContext.js'
import { todayKST } from '../../utils/dday.js'
import CoinScreen from './CoinScreen.js'
import ItemPreview from './ItemPreview.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const COLUMNS = 3
const GAP = 10
const SIDE = 16
// 꾸미기 화면에서 입히거나 놓을 수 있는 종류
const DECOR_TABS = ['character', 'pet', 'room']

const coinText = (n) => n.toLocaleString('ko-KR')

// 이름 끝 글자에 받침이 있으면 '을', 없으면 '를'
function withObject(name) {
  const code = name.charCodeAt(name.length - 1) - 0xac00
  const batchim = code >= 0 && code <= 11171 && code % 28 !== 0
  return `${name}${batchim ? '을' : '를'}`
}

function Price({ price, size = 13 }) {
  if (price === 0) return <Text style={[styles.price, { fontSize: size }]}>무료</Text>
  return (
    <View style={styles.priceRow}>
      <CoinIcon size={size - 1} />
      <Text style={[styles.price, { fontSize: size }]}>{coinText(price)}</Text>
    </View>
  )
}

function ItemCard({ item, width, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, { width }, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.owned ? '가지고 있음' : item.price === 0 ? '무료' : `${item.price}코인`}`}
    >
      <View style={[styles.cardArt, item.owned && styles.cardArtOwned]}>
        <ItemPreview preview={item.preview} size={width - 20} />
        {item.isNew && !item.owned && (
          <View style={styles.newBadge}>
            <Text style={styles.newText}>NEW</Text>
          </View>
        )}
      </View>
      <Text style={styles.cardName} numberOfLines={1}>
        {item.name}
      </Text>
      {item.owned ? <Text style={styles.ownedText}>가지고 있어요</Text> : <Price price={item.price} />}
    </Pressable>
  )
}

/**
 * 구매 확인 창. 코인이 모자라면 구매 대신 코인 충전으로 안내한다.
 */
function BuySheet({ item, bought, coins, snacks, buying, onCancel, onBuy, onCharge, onDecorate }) {
  const insets = useSafeAreaInsets()
  if (!item) return null
  const left = coins - item.price
  const lack = left < 0

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.sheetWrap}>
        <Pressable style={StyleSheet.absoluteFill} onPress={buying ? undefined : onCancel} accessibilityLabel="닫기" />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <View style={styles.sheetArt}>
            <ItemPreview preview={item.preview} size={132} />
          </View>
          <Text style={styles.sheetName}>{bought ? `${withObject(item.name)} ${item.price === 0 ? '받았어요' : '샀어요'}` : item.name}</Text>
          {bought ? (
            <View style={styles.sheetButtons}>
              <Pressable onPress={onCancel} style={[styles.sheetButton, styles.cancel]} accessibilityRole="button">
                <Text style={styles.cancelText}>확인</Text>
              </Pressable>
              <Pressable onPress={onDecorate} style={[styles.sheetButton, styles.primary]} accessibilityRole="button">
                <Text style={styles.primaryText}>꾸미러 가기</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {item.snacks ? <Text style={styles.sheetSub}>지금 간식 {snacks}개 → {snacks + item.snacks}개</Text> : null}

              <View style={styles.sheetRows}>
                <View style={styles.sheetRow}>
                  <Text style={styles.sheetLabel}>가격</Text>
                  <Price price={item.price} size={15} />
                </View>
                <View style={styles.sheetRow}>
                  <Text style={styles.sheetLabel}>가진 코인</Text>
                  <Text style={styles.sheetValue}>{coinText(coins)}</Text>
                </View>
                <View style={[styles.sheetRow, styles.sheetRowLast]}>
                  <Text style={styles.sheetLabel}>{lack ? '모자란 코인' : '사고 나면'}</Text>
                  <Text style={[styles.sheetValue, lack && styles.lack]}>{coinText(Math.abs(left))}</Text>
                </View>
              </View>

              <View style={styles.sheetButtons}>
                <Pressable onPress={onCancel} disabled={buying} style={[styles.sheetButton, styles.cancel]} accessibilityRole="button">
                  <Text style={styles.cancelText}>취소</Text>
                </Pressable>
                {lack ? (
                  <Pressable onPress={onCharge} style={[styles.sheetButton, styles.primary]} accessibilityRole="button">
                    <Text style={styles.primaryText}>코인 충전하기</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={onBuy} disabled={buying} style={[styles.sheetButton, styles.primary]} accessibilityRole="button">
                    {buying ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryText}>{item.price === 0 ? '받기' : '사기'}</Text>}
                  </Pressable>
                )}
              </View>
            </>
          )}
        </View>
      </View>
      <DialogHost />
    </Modal>
  )
}

function CheckBox({ label, checked, onPress }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} style={styles.check} accessibilityRole="checkbox" accessibilityState={{ checked }}>
      <View style={[styles.checkBox, checked && styles.checkBoxOn]}>{checked && <Text style={styles.checkMark}>✓</Text>}</View>
      <Text style={[styles.checkText, checked && styles.checkTextOn]}>{label}</Text>
    </Pressable>
  )
}

// 정렬 고르기. 누르면 버튼 바로 아래에 목록이 펼쳐진다
function SortMenu({ sort, open, onToggle, onPick }) {
  const current = SHOP_SORTS.find((s) => s.key === sort)
  return (
    <View style={styles.sortWrap}>
      <Pressable onPress={onToggle} hitSlop={6} style={styles.sortButton} accessibilityRole="button" accessibilityLabel={`정렬: ${current.label}`} accessibilityState={{ expanded: open }}>
        <Text style={styles.sortText}>{current.label}</Text>
        <Text style={styles.sortArrow}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open && (
        <View style={styles.sortMenu}>
          {SHOP_SORTS.map((s) => {
            const on = s.key === sort
            return (
              <Pressable key={s.key} onPress={() => onPick(s.key)} style={({ pressed }) => [styles.sortItem, pressed && styles.sortItemPressed]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <Text style={[styles.sortItemText, on && styles.sortItemOn]}>{s.label}</Text>
                {on && <Text style={styles.sortItemOn}>✓</Text>}
              </Pressable>
            )
          })}
        </View>
      )}
    </View>
  )
}

// 화면 아래에 잠깐 떴다 사라지는 알림
function useToast() {
  const [text, setText] = useState(null)
  const opacity = useRef(new Animated.Value(0)).current
  const timer = useRef(null)
  const show = (next) => {
    clearTimeout(timer.current)
    setText(next)
    opacity.setValue(0)
    Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }).start()
    timer.current = setTimeout(() => Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }).start(), 1600)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  const view = text ? (
    <Animated.View pointerEvents="none" style={[styles.toast, { opacity }]}>
      <Text style={styles.toastText}>{text}</Text>
    </Animated.View>
  ) : null
  return { show, view }
}

/**
 * 상점 화면. 상단바 코인을 누르거나 펫 간식이 없을 때 열린다.
 * 종류 탭(전체 · 캐릭터 · …), 정렬(최신순 · 인기순 · 가격순), 필터(보유 상품 제외 · 구매 가능 상품)로 고르고, 구매 확인 창에서 산다.
 * 산 결과(코인 · 간식 수)는 onChange({ coins, snacks })로 알려준다.
 */
export default function ShopScreen({ visible, initialTab = 'all', coins, snacks, onChange, onClose, onDecorate }) {
  const insets = useSafeAreaInsets()
  const { width: screenWidth } = useWindowDimensions()
  const [tab, setTab] = useState(initialTab)
  const [sub, setSub] = useState('all')
  const [sort, setSort] = useState('new')
  const [sortOpen, setSortOpen] = useState(false)
  const [hideOwned, setHideOwned] = useState(false)
  const [affordableOnly, setAffordableOnly] = useState(false)
  const [items, setItems] = useState(null) // null: 불러오는 중
  const [failed, setFailed] = useState(false)
  const [picked, setPicked] = useState(null)
  const [buying, setBuying] = useState(false)
  const [bought, setBought] = useState(false) // 산 뒤에는 같은 창에서 꾸미러 갈지 묻는다
  const [coinOpen, setCoinOpen] = useState(false)
  const busy = useRef(false) // 화면이 다시 그려지기 전의 연타도 막는다
  const toast = useToast()

  // 코인은 상대가 쓰거나 벌 수 있어 서버 값을 다시 받는다. 실패하면 지금 값을 그대로 둔다
  const refreshWallet = () =>
    fetchWallet()
      .then((wallet) => wallet && onChange(wallet))
      .catch(() => {})

  const load = async () => {
    setFailed(false)
    try {
      setItems(await fetchShopItems(todayKST()))
    } catch {
      setFailed(true)
    }
  }

  // 열 때마다 처음 탭으로, 목록은 새로 불러온다
  const onShow = () => {
    setTab(initialTab)
    setSub('all')
    setSortOpen(false)
    closeSheet()
    load()
    refreshWallet()
  }

  const buy = async () => {
    if (busy.current) return
    busy.current = true
    setBuying(true)
    try {
      const result = await purchaseItem(picked, { coins, snacks })
      onChange({ coins: result.coins, snacks: result.snacks })
      setItems((cur) => cur.map((it) => (it.id === result.itemId && !it.snacks ? { ...it, owned: true } : it)))
      if (DECOR_TABS.includes(picked.tab)) setBought(true)
      else {
        toast.show(picked.snacks ? `간식 ${picked.snacks}개를 샀어요` : `${withObject(picked.name)} 샀어요`)
        setPicked(null)
      }
    } catch (e) {
      const code = e instanceof ShopError ? e.code : null
      // 화면의 코인이 옛 값이면 모자란 수를 알 수 없다
      if (code === 'NOT_ENOUGH_COINS') showDialog('코인이 모자라요', e.detail.lack > 0 ? `${coinText(e.detail.lack)}코인이 더 필요해요.` : undefined)
      else if (code === 'OWNED') showDialog('이미 가지고 있어요')
      else if (code === 'NETWORK') showDialog('서버에 연결하지 못했어요', '산 것이 반영됐는지 상점을 다시 열어 확인해 주세요.')
      else showDialog('사지 못했어요', '잠시 후 다시 시도해 주세요.')
      // 상대가 먼저 샀거나 코인을 썼을 수 있어 목록과 코인을 다시 받는다
      if (code && code !== 'PURCHASE_FAILED') {
        setPicked(null)
        load()
        refreshWallet()
      }
    } finally {
      busy.current = false
      setBuying(false)
    }
  }

  const closeSheet = () => {
    setPicked(null)
    setBought(false)
  }

  // 구매 창이 닫힌 뒤에 화면을 옮긴다. Modal 두 개를 한 번에 바꾸면 화면이 멈출 수 있다
  const decorate = () => {
    const target = picked.tab
    closeSheet()
    setTimeout(() => onDecorate(target), MODAL_CLOSE_MS)
  }

  const openCharge = () => {
    setPicked(null)
    setCoinOpen(true)
  }

  const cardWidth = Math.floor((screenWidth - SIDE * 2 - GAP * (COLUMNS - 1)) / COLUMNS)
  const shown = items ? shopItemsFor(items, { tab, sub, sort, hideOwned, affordableOnly, coins }) : []
  const filtered = hideOwned || affordableOnly

  return (
    <Modal visible={visible} animationType="slide" onShow={onShow} onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          {/* 폭 전체를 차지하는 제목은 먼저 그려야 뒤로 버튼의 터치를 가리지 않는다 */}
          <Text style={styles.headerTitle}>상점</Text>
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerButton} accessibilityRole="button" accessibilityLabel="뒤로">
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Pressable onPress={() => setCoinOpen(true)} hitSlop={6} style={styles.wallet} accessibilityRole="button" accessibilityLabel={`코인 ${coins}개, 충전하기`}>
            <CoinIcon size={14} />
            <Text style={styles.walletText}>{coinText(coins)}</Text>
            <View style={styles.plus}>
              <Text style={styles.plusText}>+</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.tabs} accessibilityRole="tablist">
          {SHOP_TABS.map((t) => {
            const on = t.key === tab
            return (
              <Pressable
                key={t.key}
                onPress={() => {
                  setTab(t.key)
                  setSub('all')
                  setSortOpen(false)
                }}
                style={[styles.tab, on && styles.tabOn]}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
              >
                <Text style={[styles.tabText, on && styles.tabTextOn]}>{t.label}</Text>
              </Pressable>
            )
          })}
        </View>

        {SHOP_SUBTABS[tab] && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subsScroll} contentContainerStyle={styles.subs}>
            {SHOP_SUBTABS[tab].map((t) => {
              const on = t.key === sub
              return (
                <Pressable
                  key={t.key}
                  onPress={() => {
                    setSub(t.key)
                    setSortOpen(false)
                  }}
                  style={[styles.subChip, on && styles.subChipOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.subText, on && styles.subTextOn]}>{t.label}</Text>
                </Pressable>
              )
            })}
          </ScrollView>
        )}

        <View style={styles.filters}>
          <SortMenu
            sort={sort}
            open={sortOpen}
            onToggle={() => setSortOpen((o) => !o)}
            onPick={(key) => {
              setSort(key)
              setSortOpen(false)
            }}
          />
          <View style={styles.checks}>
            <CheckBox label="보유 상품 제외" checked={hideOwned} onPress={() => setHideOwned((v) => !v)} />
            <CheckBox label="구매 가능 상품" checked={affordableOnly} onPress={() => setAffordableOnly((v) => !v)} />
          </View>
        </View>
        {tab === 'snack' && <Text style={styles.snackNow}>지금 가진 간식 {snacks}개</Text>}

        {failed ? (
          <View style={styles.center}>
            <Text style={styles.emptyText}>상점을 불러오지 못했어요</Text>
            <Pressable onPress={load} style={styles.retry} accessibilityRole="button">
              <Text style={styles.retryText}>다시 불러오기</Text>
            </Pressable>
          </View>
        ) : !items ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : shown.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyText}>{filtered ? '조건에 맞는 아이템이 없어요' : '아직 파는 아이템이 없어요'}</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={[styles.grid, { paddingBottom: 24 + insets.bottom }]}>
            {shown.map((item) => (
              <ItemCard key={item.id} item={item} width={cardWidth} onPress={() => (item.owned ? toast.show('이미 가지고 있어요') : setPicked(item))} />
            ))}
          </ScrollView>
        )}

        {sortOpen && <Pressable style={[StyleSheet.absoluteFill, styles.menuCatcher]} onPress={() => setSortOpen(false)} accessibilityLabel="정렬 닫기" />}
        {toast.view}
      </View>

      <BuySheet item={picked} bought={bought} coins={coins} snacks={snacks} buying={buying} onCancel={closeSheet} onBuy={buy} onCharge={openCharge} onDecorate={decorate} />
      <CoinScreen visible={coinOpen} coins={coins} onChange={(next) => onChange({ coins: next.coins, snacks })} onClose={() => setCoinOpen(false)} />
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, height: 48 },
  headerButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 30, lineHeight: 32, color: colors.text },
  headerTitle: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: 16, color: colors.text },
  wallet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingLeft: 7,
    paddingRight: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
  },
  walletText: { fontSize: 13, color: colors.text },
  plus: { width: 17, height: 17, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  plusText: { fontSize: 13, lineHeight: 15, color: colors.white },

  tabs: { flexDirection: 'row', paddingHorizontal: SIDE, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.primary },
  tabText: { fontSize: 14, color: colors.muted },
  tabTextOn: { color: colors.primaryText },

  subsScroll: { flexGrow: 0, flexShrink: 0 },
  subs: { gap: 6, paddingHorizontal: SIDE, paddingTop: 12 },
  subChip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.lineSoft },
  subChipOn: { backgroundColor: colors.primary },
  subText: { fontSize: 12, color: colors.text2 },
  subTextOn: { color: colors.white },
  filters: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SIDE, paddingVertical: 12, zIndex: 2 },
  sortWrap: { zIndex: 3 },
  sortButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingLeft: 10, paddingRight: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  sortText: { fontSize: 12, color: colors.text },
  sortArrow: { fontSize: 10, color: colors.muted },
  sortMenu: {
    position: 'absolute',
    top: 34,
    left: 0,
    width: 128,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  sortItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 12 },
  sortItemPressed: { backgroundColor: colors.lineSoft },
  sortItemText: { fontSize: 13, color: colors.text2 },
  sortItemOn: { fontSize: 13, color: colors.primaryText },
  menuCatcher: { zIndex: 1 },
  checks: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  checkBox: { width: 16, height: 16, borderRadius: 4, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  checkBoxOn: { borderColor: colors.primary, backgroundColor: colors.primary },
  checkMark: { fontSize: 10, lineHeight: 12, color: colors.white },
  checkText: { fontSize: 12, color: colors.muted },
  checkTextOn: { color: colors.text },
  snackNow: { marginTop: -4, marginBottom: 10, paddingHorizontal: SIDE, fontSize: 12, color: colors.text2 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingHorizontal: SIDE },
  card: { marginBottom: 6 },
  pressed: { opacity: 0.7 },
  cardArt: { alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: 14, backgroundColor: colors.primarySoft },
  cardArtOwned: { backgroundColor: colors.lineSoft },
  newBadge: { position: 'absolute', top: 6, left: 6, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6, backgroundColor: colors.heart },
  newText: { fontSize: 9, color: colors.white },
  cardName: { marginTop: 6, fontSize: 13, color: colors.text },
  ownedText: { marginTop: 2, fontSize: 12, color: colors.faint },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  price: { fontSize: 13, color: colors.text2 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyText: { fontSize: 14, color: colors.muted },
  retry: { paddingVertical: 9, paddingHorizontal: 16, borderRadius: 10, backgroundColor: colors.primarySoft },
  retryText: { fontSize: 13, color: colors.primaryText },

  toast: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 48,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(26,26,26,0.85)',
  },
  toastText: { fontSize: 13, color: colors.white },

  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { paddingTop: 20, paddingHorizontal: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.white },
  sheetArt: { alignSelf: 'center', padding: 12, borderRadius: 18, backgroundColor: colors.primarySoft },
  sheetName: { marginTop: 12, fontSize: 17, color: colors.text, textAlign: 'center' },
  sheetSub: { marginTop: 4, fontSize: 13, color: colors.text2, textAlign: 'center' },
  sheetRows: { marginTop: 16, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.lineSoft },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  sheetRowLast: { borderBottomWidth: 0 },
  sheetLabel: { fontSize: 13, color: colors.muted },
  sheetValue: { fontSize: 15, color: colors.text },
  lack: { color: colors.danger },
  sheetButtons: { flexDirection: 'row', gap: 8, marginTop: 16 },
  sheetButton: { flex: 1, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cancel: { backgroundColor: colors.lineSoft },
  cancelText: { fontSize: 15, color: colors.text2 },
  primary: { backgroundColor: colors.primary },
  primaryText: { fontSize: 15, color: colors.white },
})
