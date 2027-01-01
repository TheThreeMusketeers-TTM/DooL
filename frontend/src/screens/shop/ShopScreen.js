import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Animated, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Text } from '../../components/AppText.js'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { MAX_QUANTITY, SHOP_SORTS, SHOP_SUBTABS, SHOP_TABS, ShopError, fetchShopItems, fetchWallet, findShopItem, oneTimeOf, purchaseItems, shopItemsFor } from '../../api/shop.js'
import CoinIcon from '../../components/CoinIcon.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors } from '../../theme/colors.js'
import { MODAL_CLOSE_MS } from '../notification/noticeContext.js'
import { todayKST } from '../../utils/dday.js'
import CartPage from './CartPage.js'
import CoinScreen from './CoinScreen.js'
import ItemPreview from './ItemPreview.js'
import { Price, SNACK_LIMIT_NOTE, Stepper, coinText } from './shopParts.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const COLUMNS = 3
const GAP = 10
const SIDE = 16
// 꾸미기 화면에서 입히거나 놓을 수 있는 종류
const DECOR_TABS = ['character', 'pet', 'room']

// 이름 끝 글자에 받침이 있으면 '을', 없으면 '를'
function withObject(name) {
  const code = name.charCodeAt(name.length - 1) - 0xac00
  const batchim = code >= 0 && code <= 11171 && code % 28 !== 0
  return `${name}${batchim ? '을' : '를'}`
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
      {!item.owned && item.count > 0 && <Text style={styles.ownedText}>일회용 {item.count}장</Text>}
    </Pressable>
  )
}

/**
 * 구매 확인 창. 코인이 모자라면 구매 대신 코인 충전으로 안내한다.
 */
function BuySheet({ item: shown, once, onOnce, quantity, onQuantity, bought, coins, snacks, buying, onCancel, onAdd, onBuy, onCharge, onDecorate }) {
  const insets = useSafeAreaInsets()
  if (!shown) return null
  const item = once ? oneTimeOf(shown) : shown
  const price = item.price * quantity
  const left = coins - price
  const lack = left < 0

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.sheetWrap}>
        <Pressable style={StyleSheet.absoluteFill} onPress={buying ? undefined : onCancel} accessibilityLabel="닫기" />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <View style={styles.sheetArt}>
            <ItemPreview preview={item.preview} size={132} />
          </View>
          <Text style={styles.sheetName}>{bought ? `${withObject(item.name)} ${item.price === 0 ? '받았어요' : '샀어요'}` : shown.name}</Text>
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
              {shown.once ? (
                <View style={styles.kinds}>
                  {[[false, '영구 소장', shown.price], [true, '일회용 1장', shown.once.price]].map(([value, label, cost]) => (
                    <Pressable key={label} onPress={() => onOnce(value)} disabled={buying} style={[styles.kind, once === value && styles.kindOn]} accessibilityRole="button" accessibilityState={{ selected: once === value }}>
                      <Text style={[styles.kindText, once === value && styles.kindTextOn]}>{label}</Text>
                      <Price price={cost} />
                    </Pressable>
                  ))}
                </View>
              ) : null}
              {once ? <Text style={styles.sheetSub}>편지 한 통에 1장 써요 · 지금 {shown.count}장 → {shown.count + quantity}장</Text> : null}
              {item.snacks ? <Text style={styles.sheetSub}>지금 간식 {snacks}개 → {snacks + item.snacks * quantity}개</Text> : null}
              {item.snacks ? <Text style={styles.sheetNote}>{SNACK_LIMIT_NOTE}</Text> : null}
              {item.snacks || item.consumable ? (
                <View style={styles.sheetQuantity}>
                  <Text style={styles.sheetLabel}>수량</Text>
                  <Stepper value={quantity} onChange={onQuantity} disabled={buying} />
                </View>
              ) : null}

              <View style={styles.sheetRows}>
                <View style={styles.sheetRow}>
                  <Text style={styles.sheetLabel}>{item.snacks || item.consumable ? '총 상품 금액' : '가격'}</Text>
                  <Price price={price} size={15} />
                </View>
                <View style={styles.sheetRow}>
                  <Text style={styles.sheetLabel}>보유 코인</Text>
                  <Text style={styles.sheetValue}>{coinText(coins)}</Text>
                </View>
                <View style={[styles.sheetRow, styles.sheetRowLast]}>
                  <Text style={styles.sheetLabel}>{lack ? '부족한 코인' : '구매 후 코인'}</Text>
                  <Text style={[styles.sheetValue, lack && styles.lack]}>{coinText(Math.abs(left))}</Text>
                </View>
              </View>

              <View style={styles.sheetButtons}>
                {item.price === 0 ? (
                  <Pressable onPress={onCancel} disabled={buying} style={[styles.sheetButton, styles.cancel]} accessibilityRole="button">
                    <Text style={styles.cancelText}>취소</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={onAdd} disabled={buying} style={[styles.sheetButton, styles.add]} accessibilityRole="button">
                    <Text style={styles.addText}>장바구니</Text>
                  </Pressable>
                )}
                {lack ? (
                  <Pressable onPress={onCharge} style={[styles.sheetButton, styles.primary]} accessibilityRole="button">
                    <Text style={styles.primaryText}>코인 충전하기</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={onBuy} disabled={buying} style={[styles.sheetButton, styles.primary]} accessibilityRole="button">
                    {buying ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryText}>{item.price === 0 ? '받기' : '바로 구매'}</Text>}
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
  const [action, setAction] = useState(null) // { label, onPress }
  const show = (next, nextAction = null) => {
    clearTimeout(timer.current)
    setText(next)
    setAction(nextAction)
    opacity.setValue(0)
    Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }).start()
    const hide = () => Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setText(null))
    timer.current = setTimeout(hide, nextAction ? 2600 : 1600)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  const view = text ? (
    <Animated.View pointerEvents={action ? 'box-none' : 'none'} style={[styles.toast, { opacity }]}>
      <Text style={styles.toastText}>{text}</Text>
      {action && (
        <Pressable onPress={action.onPress} hitSlop={10} accessibilityRole="button">
          <Text style={styles.toastAction}>{action.label} ›</Text>
        </Pressable>
      )}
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
  const [quantity, setQuantity] = useState(1)
  const [once, setOnce] = useState(false) // 편지지를 일회용으로 살지
  const [cart, setCart] = useState([]) // [{ id, quantity }] 상점을 닫아도 남는다
  const [cartOpen, setCartOpen] = useState(false)
  const [cartBought, setCartBought] = useState(null) // 장바구니로 산 상품들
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
    closeCart()
    load()
    refreshWallet()
  }

  // 그사이 사서 가진 것이 된 상품은 장바구니에서 빠진다
  const cartLines = cart.flatMap(({ id, quantity: count }) => {
    const item = items && findShopItem(items, id)
    return item && !item.owned ? [{ item, quantity: count }] : []
  })

  // 구매 창에서 지금 고른 상품. 일회용을 골랐으면 일회용 상품
  const product = once ? oneTimeOf(picked) : picked
  const chooseOnce = (next) => {
    setOnce(next)
    setQuantity(1)
  }

  const pick = (item) => {
    setOnce(false)
    setQuantity(1)
    setPicked(item)
  }

  const addToCart = () => {
    const inCart = cart.find((line) => line.id === product.id)
    const goCart = { label: '보러 가기', onPress: () => setCartOpen(true) }
    if (inCart && !product.snacks && !product.consumable) toast.show('이미 담은 상품이에요', goCart)
    else if (product.consumable && cart.some((line) => line.id === picked.id)) toast.show('영구 소장을 이미 담았어요', goCart)
    else {
      const count = Math.min(MAX_QUANTITY, (inCart?.quantity ?? 0) + quantity)
      // 영구 소장을 담으면 같은 편지지의 일회용은 필요 없다
      const onceId = oneTimeOf(product)?.id
      setCart((cur) => {
        const rest = cur.filter((line) => line.id !== onceId)
        return inCart ? rest.map((line) => (line.id === product.id ? { ...line, quantity: count } : line)) : [...rest, { id: product.id, quantity: count }]
      })
      toast.show('장바구니에 담았어요', goCart)
    }
    setPicked(null)
  }

  const removeFromCart = (ids) => setCart((cur) => cur.filter((line) => !ids.includes(line.id)))
  const setCartQuantity = (id, count) => setCart((cur) => cur.map((line) => (line.id === id ? { ...line, quantity: count } : line)))

  // 사고 나면 코인 · 간식 · 보유 표시 · 장바구니를 맞춘다. 실패하면 알려주고 null
  const pay = async (lines) => {
    if (busy.current) return null
    busy.current = true
    setBuying(true)
    try {
      const result = await purchaseItems(lines, { coins, snacks })
      onChange({ coins: result.coins, snacks: result.snacks })
      setItems((cur) =>
        cur.map((it) => {
          const bought = lines.find((line) => line.item.id === oneTimeOf(it)?.id)
          if (bought) return { ...it, count: it.count + bought.quantity }
          return result.itemIds.includes(it.id) && !it.snacks ? { ...it, owned: true } : it
        }),
      )
      return result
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
      return null
    } finally {
      busy.current = false
      setBuying(false)
    }
  }

  const buy = async () => {
    if (!(await pay([{ item: product, quantity }]))) return
    if (DECOR_TABS.includes(picked.tab)) setBought(true)
    else {
      toast.show('구매가 완료됐어요')
      setPicked(null)
    }
  }

  const buyCart = async (lines) => {
    if (!(await pay(lines))) return
    setCartBought(lines)
    removeFromCart(lines.map((line) => line.item.id))
  }

  const closeSheet = () => {
    setPicked(null)
    setBought(false)
  }

  const closeCart = () => {
    setCartOpen(false)
    setCartBought(null)
  }

  // 구매 창이 닫힌 뒤에 화면을 옮긴다. Modal 두 개를 한 번에 바꾸면 화면이 멈출 수 있다
  const decorate = (target) => {
    closeSheet()
    closeCart()
    setTimeout(() => onDecorate(target), MODAL_CLOSE_MS)
  }

  const openCharge = () => {
    setPicked(null)
    setCoinOpen(true)
  }

  const cartDecorTab = cartBought?.find(({ item }) => DECOR_TABS.includes(item.tab))?.item.tab

  const cardWidth = Math.floor((screenWidth - SIDE * 2 - GAP * (COLUMNS - 1)) / COLUMNS)
  const shown = items ? shopItemsFor(items, { tab, sub, sort, hideOwned, affordableOnly, coins }) : []
  const filtered = hideOwned || affordableOnly

  return (
    <Modal visible={visible} animationType="slide" onShow={onShow} onRequestClose={cartOpen ? (buying ? () => {} : closeCart) : onClose}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          {/* 폭 전체를 차지하는 제목은 먼저 그려야 뒤로 버튼의 터치를 가리지 않는다 */}
          <Text style={styles.headerTitle}>상점</Text>
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerButton} accessibilityRole="button" accessibilityLabel="뒤로">
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <View style={styles.headerRight}>
          <Pressable onPress={() => setCoinOpen(true)} hitSlop={6} style={styles.wallet} accessibilityRole="button" accessibilityLabel={`코인 ${coins}개, 충전하기`}>
            <CoinIcon size={14} />
            <Text style={styles.walletText}>{coinText(coins)}</Text>
            <View style={styles.plus}>
              <Text style={styles.plusText}>+</Text>
            </View>
          </Pressable>
          <Pressable onPress={() => setCartOpen(true)} hitSlop={8} style={styles.headerButton} accessibilityRole="button" accessibilityLabel={`장바구니 ${cartLines.length}개`}>
            <PixelIcon name="cart" width={24} />
            {cartLines.length > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{cartLines.length}</Text>
              </View>
            )}
          </Pressable>
          </View>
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
              <ItemCard key={item.id} item={item} width={cardWidth} onPress={() => (item.owned ? toast.show('이미 가지고 있어요') : pick(item))} />
            ))}
          </ScrollView>
        )}

        {sortOpen && <Pressable style={[StyleSheet.absoluteFill, styles.menuCatcher]} onPress={() => setSortOpen(false)} accessibilityLabel="정렬 닫기" />}
        {cartOpen && (
          <CartPage
            lines={cartLines}
            boughtItems={cartBought}
            coins={coins}
            snacks={snacks}
            buying={buying}
            onQuantity={setCartQuantity}
            onRemove={removeFromCart}
            onClose={closeCart}
            onBuy={buyCart}
            onCharge={openCharge}
            onDecorate={cartDecorTab ? () => decorate(cartDecorTab) : undefined}
          />
        )}
        {toast.view}
      </View>

      <BuySheet item={picked} once={once} onOnce={chooseOnce} quantity={quantity} onQuantity={setQuantity} bought={bought} coins={coins} snacks={snacks} buying={buying} onCancel={closeSheet} onAdd={addToCart} onBuy={buy} onCharge={openCharge} onDecorate={() => decorate(picked.tab)} />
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

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyText: { fontSize: 14, color: colors.muted },
  retry: { paddingVertical: 9, paddingHorizontal: 16, borderRadius: 10, backgroundColor: colors.primarySoft },
  retryText: { fontSize: 13, color: colors.primaryText },

  toast: {
    position: 'absolute',
    zIndex: 4,
    alignSelf: 'center',
    bottom: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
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
  sheetNote: { marginTop: 6, fontSize: 11, color: colors.muted, textAlign: 'center' },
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
  kinds: { flexDirection: 'row', gap: 8, marginTop: 14 },
  kind: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border },
  kindOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  kindText: { fontSize: 13, color: colors.text2 },
  kindTextOn: { color: colors.primaryText },
  sheetQuantity: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingHorizontal: 14 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: { position: 'absolute', top: 1, right: -1, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: colors.heart, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 10, lineHeight: 12, color: colors.white },
  toastAction: { fontSize: 13, color: '#CFC8FF' },
  add: { backgroundColor: colors.primarySoft },
  addText: { fontSize: 15, color: colors.primaryText },
  primary: { backgroundColor: colors.primary },
  primaryText: { fontSize: 15, color: colors.white },
})
