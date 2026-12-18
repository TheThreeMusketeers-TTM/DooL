// 상점과 코인 충전. 상점 API(DL-22·DL-23)와 인앱 결제(DL-25)가 생기기 전까지는
// 서버에 보내지 않고 앱 안의 목록과 규칙으로 돌려준다. API가 생기면 이 파일의 함수 안만 바꾼다 (DL-24·DL-25).

const FAKE_DELAY_MS = 350
const wait = (ms = FAKE_DELAY_MS) => new Promise((resolve) => setTimeout(resolve, ms))

export const SHOP_TABS = [
  { key: 'all', label: '전체' },
  { key: 'character', label: '캐릭터' },
  { key: 'pet', label: '펫' },
  { key: 'room', label: '방' },
  { key: 'snack', label: '간식' },
  { key: 'letter', label: '편지지' },
]

// 탭 안의 세부 종류. 없는 탭은 세부 종류 없이 보여준다
// 캐릭터 레이어와 맞춘다: 헤어=hair, 상의=outfit(원피스 포함), 하의=bottom, 신발=shoes, 액세서리=accessory
export const SHOP_SUBTABS = {
  character: [
    { key: 'all', label: '전체' },
    { key: 'hair', label: '헤어' },
    { key: 'top', label: '상의' },
    { key: 'bottom', label: '하의' },
    { key: 'shoes', label: '신발' },
    { key: 'accessory', label: '액세서리' },
  ],
  room: [
    { key: 'all', label: '전체' },
    { key: 'furniture', label: '가구' },
    { key: 'wall', label: '벽지' },
    { key: 'floor', label: '바닥' },
  ],
}

export const SHOP_SORTS = [
  { key: 'new', label: '최신순' },
  { key: 'popular', label: '인기순' },
  { key: 'cheap', label: '낮은 가격순' },
  { key: 'pricey', label: '높은 가격순' },
]

const NEW_DAYS = 14 // 판매 시작 후 며칠까지 '새로 나왔어요'인지

/**
 * 아이템 그림(preview)
 *  { type: 'character', layer, item, body } 캐릭터 몸에 입혀서 보여준다
 *  { type: 'furniture', item }               가구 그림
 *  { type: 'icon', name }                    도트 아이콘 (PixelIcon)
 *  { type: 'placeholder' }                   그림이 아직 없는 아이템 (Epic 4에서 그린다)
 * snacks: 사면 늘어나는 간식 수. 간식은 여러 번 살 수 있고 보유 표시가 없다
 * wear: 꾸미기에서 입히는 값 (DL-26). 캐릭터 { layer, item, body? } (body가 있으면 그 몸에만 맞는다),
 *       펫 소품 { petAccessory }, 방 { furniture } / { wall } / { floor }
 */
const CATALOG = [
  { id: 'hair-bob', tab: 'character', sub: 'hair', name: '단발머리', price: 0, wear: { layer: 'hair', item: 'BOB', body: 'FEMALE' }, preview: { type: 'character', layer: 'hair', item: 'BOB', body: 'FEMALE' }, addedOn: '2026-11-01', sold: 120 },
  { id: 'hair-short', tab: 'character', sub: 'hair', name: '짧은 머리', price: 0, wear: { layer: 'hair', item: 'SHORT', body: 'MALE' }, preview: { type: 'character', layer: 'hair', item: 'SHORT', body: 'MALE' }, addedOn: '2026-11-01', sold: 110 },
  { id: 'outfit-tee-f', tab: 'character', sub: 'top', name: '기본 티셔츠', price: 0, wear: { layer: 'outfit', item: 'TEE_FEMALE', body: 'FEMALE' }, preview: { type: 'character', layer: 'outfit', item: 'TEE_FEMALE', body: 'FEMALE' }, addedOn: '2026-11-01', sold: 90 },
  { id: 'outfit-tee-m', tab: 'character', sub: 'top', name: '기본 티셔츠 (남)', price: 0, wear: { layer: 'outfit', item: 'TEE_MALE', body: 'MALE' }, preview: { type: 'character', layer: 'outfit', item: 'TEE_MALE', body: 'MALE' }, addedOn: '2026-11-01', sold: 85 },
  { id: 'bottom-shorts', tab: 'character', sub: 'bottom', name: '기본 반바지', price: 0, wear: { layer: 'bottom', item: 'SHORTS', body: 'MALE' }, preview: { type: 'character', layer: 'bottom', item: 'SHORTS', body: 'MALE' }, addedOn: '2026-12-10', sold: 40 },

  { id: 'dress-sky', tab: 'character', sub: 'top', name: '하늘 원피스', price: 280, wear: { layer: 'outfit', item: 'DRESS_SKY', body: 'FEMALE' }, preview: { type: 'placeholder' }, addedOn: '2026-12-17', sold: 12 },
  { id: 'shoes-sneakers', tab: 'character', sub: 'shoes', name: '운동화', price: 160, wear: { layer: 'shoes', item: 'SNEAKERS' }, preview: { type: 'placeholder' }, addedOn: '2026-12-05', sold: 33 },
  { id: 'acc-hairpin', tab: 'character', sub: 'accessory', name: '하트 머리핀', price: 90, wear: { layer: 'accessory', item: 'HAIRPIN_HEART' }, preview: { type: 'placeholder' }, addedOn: '2026-11-25', sold: 64 },

  { id: 'pet-ribbon', tab: 'pet', name: '리본', price: 150, wear: { petAccessory: 'RIBBON' }, preview: { type: 'placeholder' }, addedOn: '2026-12-12', sold: 30 },
  { id: 'pet-beanie', tab: 'pet', name: '털모자', price: 200, wear: { petAccessory: 'BEANIE' }, preview: { type: 'placeholder' }, addedOn: '2026-11-20', sold: 55 },
  { id: 'pet-scarf', tab: 'pet', name: '목도리', price: 180, wear: { petAccessory: 'SCARF' }, preview: { type: 'placeholder' }, addedOn: '2026-11-20', sold: 25 },

  { id: 'room-garland', tab: 'room', sub: 'furniture', name: '가랜드', price: 250, wear: { furniture: 'GARLAND' }, preview: { type: 'furniture', item: 'GARLAND' }, addedOn: '2026-12-15', sold: 35 },
  { id: 'room-frame-photo', tab: 'room', sub: 'furniture', name: '사진 액자', price: 180, wear: { furniture: 'FRAME_PHOTO' }, preview: { type: 'furniture', item: 'FRAME_PHOTO' }, addedOn: '2026-11-10', sold: 70 },
  { id: 'room-frame-heart', tab: 'room', sub: 'furniture', name: '하트 액자', price: 150, wear: { furniture: 'FRAME_HEART' }, preview: { type: 'furniture', item: 'FRAME_HEART' }, addedOn: '2026-11-10', sold: 95 },
  { id: 'room-shelf', tab: 'room', sub: 'furniture', name: '책 선반', price: 300, wear: { furniture: 'SHELF_BOOKS' }, preview: { type: 'furniture', item: 'SHELF_BOOKS' }, addedOn: '2026-11-10', sold: 45 },
  { id: 'room-lamp', tab: 'room', sub: 'furniture', name: '스탠드 조명', price: 350, wear: { furniture: 'FLOOR_LAMP' }, preview: { type: 'furniture', item: 'FLOOR_LAMP' }, addedOn: '2026-12-08', sold: 20 },

  { id: 'room-rug', tab: 'room', sub: 'furniture', name: '동그란 러그', price: 0, wear: { furniture: 'RUG_ROUND' }, preview: { type: 'furniture', item: 'RUG_ROUND' }, addedOn: '2026-11-01', sold: 200 },
  { id: 'room-plant', tab: 'room', sub: 'furniture', name: '작은 화분', price: 80, wear: { furniture: 'PLANT_SMALL' }, preview: { type: 'furniture', item: 'PLANT_SMALL' }, addedOn: '2026-12-19', sold: 10 },

  { id: 'room-wall-cream', tab: 'room', sub: 'wall', name: '크림 벽지', price: 400, wear: { wall: 'WALL_CREAM' }, preview: { type: 'placeholder' }, addedOn: '2026-12-11', sold: 18 },
  { id: 'room-floor-wood', tab: 'room', sub: 'floor', name: '나무 바닥', price: 400, wear: { floor: 'FLOOR_WOOD' }, preview: { type: 'placeholder' }, addedOn: '2026-11-28', sold: 22 },

  { id: 'snack-1', tab: 'snack', name: '간식 1개', price: 30, snacks: 1, preview: { type: 'icon', name: 'cookie' }, addedOn: '2026-11-01', sold: 300 },
  { id: 'snack-5', tab: 'snack', name: '간식 5개', price: 130, snacks: 5, preview: { type: 'icon', name: 'cookie' }, addedOn: '2026-11-01', sold: 210 },
  { id: 'snack-12', tab: 'snack', name: '간식 12개', price: 290, snacks: 12, preview: { type: 'icon', name: 'cookie' }, addedOn: '2026-12-10', sold: 60 },

  { id: 'letter-basic', tab: 'letter', name: '기본 편지지', price: 0, preview: { type: 'icon', name: 'mail' }, addedOn: '2026-11-01', sold: 150 },
  { id: 'letter-heart', tab: 'letter', name: '하트 편지지', price: 100, preview: { type: 'placeholder' }, addedOn: '2026-12-14', sold: 15 },
  { id: 'letter-snow', tab: 'letter', name: '눈 오는 날 편지지', price: 120, preview: { type: 'placeholder' }, addedOn: '2026-12-16', sold: 8 },
]

// 처음부터 가진 아이템 (기본 캐릭터 옷 · 기본 편지지). 서버에서는 보유 표에서 가져온다
// 동그란 러그는 기본 방에 깔려 있는 가구라 처음부터 준다.
// 작은 화분은 가구 배치를 바로 해볼 수 있게 처음부터 준다 (서버 연결 때 기본 보유 여부를 다시 정한다)
const owned = new Set(['hair-bob', 'hair-short', 'outfit-tee-f', 'outfit-tee-m', 'bottom-shorts', 'room-rug', 'room-plant', 'letter-basic'])

function daysSince(date, today) {
  return Math.floor((Date.parse(today) - Date.parse(date)) / 86400000)
}

function toShopItem(item, today) {
  return {
    ...item,
    owned: !item.snacks && owned.has(item.id),
    isNew: daysSince(item.addedOn, today) <= NEW_DAYS,
  }
}

export class ShopError extends Error {
  /** @param {'NOT_ENOUGH_COINS'|'OWNED'|'NOT_FOUND'|'PURCHASE_CANCELLED'|'PURCHASE_FAILED'} code */
  constructor(code, detail) {
    super(code)
    this.code = code
    this.detail = detail
  }
}

/**
 * 상점 아이템 목록
 * @param {string} today 'YYYY-MM-DD' (새로 나왔어요 계산용)
 * @returns {Promise<Array<{ id, tab, name, price, preview, snacks?, owned, isNew, sold }>>}
 */
export async function fetchShopItems(today) {
  // TODO(DL-24): GET /api/shop/items
  await wait()
  return CATALOG.map((item) => toShopItem(item, today))
}

const SORTERS = {
  new: (a, b) => b.addedOn.localeCompare(a.addedOn),
  popular: (a, b) => b.sold - a.sold,
  cheap: (a, b) => a.price - b.price,
  pricey: (a, b) => b.price - a.price,
}

/**
 * 탭 · 정렬 · 필터에 맞는 아이템
 * @param {Array} items fetchShopItems 결과
 * @param {{ tab: string, sub?: string, sort: string, hideOwned?: boolean, affordableOnly?: boolean, coins?: number }} options
 *   tab 'all'이면 모든 종류, sub 탭 안의 세부 종류('all'이거나 없으면 전부), hideOwned 보유 상품 제외, affordableOnly 가진 코인으로 살 수 있는 것만 (보유 상품도 빠진다)
 */
export function shopItemsFor(items, { tab, sub = 'all', sort, hideOwned = false, affordableOnly = false, coins = 0 }) {
  const list = items.filter(
    (item) =>
      (tab === 'all' || item.tab === tab) &&
      (tab === 'all' || sub === 'all' || item.sub === sub) &&
      !(hideOwned && item.owned) &&
      !(affordableOnly && (item.owned || item.price > coins)),
  )
  // 같은 값이면 많이 팔린 순으로
  return list.sort((a, b) => (SORTERS[sort] ?? SORTERS.new)(a, b) || b.sold - a.sold)
}

/**
 * 아이템 구매. 코인이 모자라거나 이미 가진 아이템이면 ShopError
 * @param {object} item 상점 아이템
 * @param {{ coins: number, snacks: number }} wallet 지금 코인 · 간식 수
 * @returns {Promise<{ coins: number, snacks: number, itemId: string }>}
 */
export async function purchaseItem(item, wallet) {
  // TODO(DL-24): POST /api/shop/items/{id}/purchase
  await wait()
  const found = CATALOG.find((it) => it.id === item.id)
  if (!found) throw new ShopError('NOT_FOUND')
  if (!found.snacks && owned.has(found.id)) throw new ShopError('OWNED')
  if (wallet.coins < found.price) throw new ShopError('NOT_ENOUGH_COINS', { lack: found.price - wallet.coins })
  if (!found.snacks) owned.add(found.id)
  return {
    itemId: found.id,
    coins: wallet.coins - found.price,
    snacks: wallet.snacks + (found.snacks ?? 0),
  }
}

// 코인 충전 상품. id는 스토어(App Store · Google Play)에 등록할 상품 ID와 같게 둔다. 가격은 임시
export const COIN_PRODUCTS = [
  { id: 'COIN_100', coins: 100, bonus: 0, priceLabel: '1,200원' },
  { id: 'COIN_500', coins: 500, bonus: 50, priceLabel: '5,900원', badge: '인기' },
  { id: 'COIN_1200', coins: 1200, bonus: 200, priceLabel: '12,000원' },
  { id: 'COIN_3000', coins: 3000, bonus: 700, priceLabel: '29,000원', badge: '가장 많이' },
]

/**
 * 코인 충전. 지금은 결제하지 않고 바로 충전된 것처럼 돌려준다
 * @param {object} product COIN_PRODUCTS의 상품
 * @param {number} coins 지금 코인
 * @returns {Promise<{ coins: number, added: number }>}
 */
export async function buyCoins(product, coins) {
  // TODO(DL-25): 스토어 인앱 결제 → 서버가 영수증을 확인한 뒤 코인 지급
  await wait(700)
  const added = product.coins + product.bonus
  return { coins: coins + added, added }
}
