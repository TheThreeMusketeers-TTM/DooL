import { ApiError, hasServer, request } from './client.js'

// 상점과 코인 충전. 서버 주소가 없으면 앱 안의 목록과 규칙으로 돌려준다. 코인 충전은 아직 가짜다 (DL-25).
// 서버를 쓸 때도 CATALOG의 그림(preview)과 출시일은 앱 것을 쓴다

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
 *  { type: 'character', layer, items: { FEMALE, MALE } }  몸마다 그림이 따로 있는 옷 (보는 몸의 그림, 몸을 모르면 여성)
 *  { type: 'petAccessory', item }            펫 소품 그림 (sprites.js의 PET_ACCESSORY_SPRITES)
 *  { type: 'wall' | 'floor', item }          벽지·바닥 무늬 (sprites.js의 WALL_SPRITES · FLOOR_SPRITES를 네모 칸에 반복, 기본 벽지·바닥은 방 그림에서 잘라 보여준다)
 *  { type: 'letter', item }                  편지지 그림 (sprites.js의 LETTER_SPRITES, 줄칸을 줄여서 보여준다)
 *  { type: 'placeholder' }                   그림이 아직 없는 아이템 (Epic 4에서 그린다)
 * snacks: 사면 늘어나는 간식 수. 간식은 여러 번 살 수 있고 보유 표시가 없다
 * once: 일회용으로도 파는 편지지. 편지 한 통에 1장 쓰고, count는 남은 장수
 * wear: 꾸미기에서 입히는 값 (DL-26). 캐릭터 { layer, item, body? } (body가 있으면 그 몸에만 맞는다),
 *       펫 소품 { petAccessory }, 방 { furniture } / { wall } / { floor }
 */
const CATALOG = [
  { id: 'hair-bob', tab: 'character', sub: 'hair', name: '단발머리', price: 0, wear: { layer: 'hair', item: 'BOB', body: 'FEMALE' }, preview: { type: 'character', layer: 'hair', item: 'BOB', body: 'FEMALE' }, addedOn: '2026-11-01', sold: 120 },
  { id: 'hair-short', tab: 'character', sub: 'hair', name: '짧은 머리', price: 0, wear: { layer: 'hair', item: 'SHORT', body: 'MALE' }, preview: { type: 'character', layer: 'hair', item: 'SHORT', body: 'MALE' }, addedOn: '2026-11-01', sold: 110 },
  { id: 'outfit-tee', tab: 'character', sub: 'top', name: '기본 티셔츠', price: 0, wear: { layer: 'outfit', items: { FEMALE: 'TEE_FEMALE', MALE: 'TEE_MALE' } }, preview: { type: 'character', layer: 'outfit', items: { FEMALE: 'TEE_FEMALE', MALE: 'TEE_MALE' } }, addedOn: '2026-11-01', sold: 90 },
  { id: 'bottom-shorts', tab: 'character', sub: 'bottom', name: '기본 반바지', price: 0, wear: { layer: 'bottom', item: 'SHORTS', body: 'MALE' }, preview: { type: 'character', layer: 'bottom', item: 'SHORTS', body: 'MALE' }, addedOn: '2026-12-10', sold: 40 },

  { id: 'dress-sky', tab: 'character', sub: 'top', name: '민소매 원피스', price: 280, wear: { layer: 'outfit', item: 'DRESS_SKY', body: 'FEMALE' }, preview: { type: 'character', layer: 'outfit', item: 'DRESS_SKY', body: 'FEMALE' }, addedOn: '2026-12-17', sold: 12 },
  { id: 'shoes-sneakers', tab: 'character', sub: 'shoes', name: '운동화', price: 160, wear: { layer: 'shoes', item: 'SNEAKERS' }, preview: { type: 'character', layer: 'shoes', item: 'SNEAKERS' }, addedOn: '2026-12-05', sold: 33 },
  { id: 'acc-hairpin', tab: 'character', sub: 'accessory', name: '하트 머리핀', price: 90, wear: { layer: 'accessory', item: 'HAIRPIN_HEART' }, preview: { type: 'character', layer: 'accessory', item: 'HAIRPIN_HEART' }, addedOn: '2026-11-25', sold: 64 },
  { id: 'hair-long', tab: 'character', sub: 'hair', name: '긴 생머리', price: 220, wear: { layer: 'hair', item: 'LONG' }, preview: { type: 'character', layer: 'hair', item: 'LONG' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'hair-bun', tab: 'character', sub: 'hair', name: '똥머리', price: 220, wear: { layer: 'hair', item: 'BUN' }, preview: { type: 'character', layer: 'hair', item: 'BUN' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'hair-curly', tab: 'character', sub: 'hair', name: '곱슬 파마', price: 220, wear: { layer: 'hair', item: 'CURLY' }, preview: { type: 'character', layer: 'hair', item: 'CURLY' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'outfit-hoodie', tab: 'character', sub: 'top', name: '후드티', price: 260, wear: { layer: 'outfit', items: { FEMALE: 'HOODIE_FEMALE', MALE: 'HOODIE_MALE' } }, preview: { type: 'character', layer: 'outfit', items: { FEMALE: 'HOODIE_FEMALE', MALE: 'HOODIE_MALE' } }, addedOn: '2026-12-19', sold: 0 },
  { id: 'outfit-shirt', tab: 'character', sub: 'top', name: '셔츠', price: 240, wear: { layer: 'outfit', items: { FEMALE: 'SHIRT_FEMALE', MALE: 'SHIRT_MALE' } }, preview: { type: 'character', layer: 'outfit', items: { FEMALE: 'SHIRT_FEMALE', MALE: 'SHIRT_MALE' } }, addedOn: '2026-12-19', sold: 0 },
  { id: 'outfit-knit', tab: 'character', sub: 'top', name: '니트', price: 260, wear: { layer: 'outfit', items: { FEMALE: 'KNIT_FEMALE', MALE: 'KNIT_MALE' } }, preview: { type: 'character', layer: 'outfit', items: { FEMALE: 'KNIT_FEMALE', MALE: 'KNIT_MALE' } }, addedOn: '2026-12-19', sold: 0 },
  { id: 'bottom-pants', tab: 'character', sub: 'bottom', name: '청바지', price: 220, wear: { layer: 'bottom', item: 'PANTS' }, preview: { type: 'character', layer: 'bottom', item: 'PANTS' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'bottom-skirt', tab: 'character', sub: 'bottom', name: '체크 치마', price: 220, wear: { layer: 'bottom', item: 'SKIRT' }, preview: { type: 'character', layer: 'bottom', item: 'SKIRT' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'shoes-loafers', tab: 'character', sub: 'shoes', name: '구두', price: 180, wear: { layer: 'shoes', item: 'LOAFERS' }, preview: { type: 'character', layer: 'shoes', item: 'LOAFERS' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'shoes-boots', tab: 'character', sub: 'shoes', name: '장화', price: 200, wear: { layer: 'shoes', item: 'BOOTS' }, preview: { type: 'character', layer: 'shoes', item: 'BOOTS' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'acc-glasses', tab: 'character', sub: 'accessory', name: '동그란 안경', price: 120, wear: { layer: 'accessory', item: 'GLASSES' }, preview: { type: 'character', layer: 'accessory', item: 'GLASSES' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'acc-ribbon', tab: 'character', sub: 'accessory', name: '리본 머리띠', price: 120, wear: { layer: 'accessory', item: 'RIBBON_BOW' }, preview: { type: 'character', layer: 'accessory', item: 'RIBBON_BOW' }, addedOn: '2026-12-19', sold: 0 },

  { id: 'pet-ribbon', tab: 'pet', name: '리본', price: 150, wear: { petAccessory: 'RIBBON' }, preview: { type: 'petAccessory', item: 'RIBBON' }, addedOn: '2026-12-12', sold: 30 },
  { id: 'pet-beanie', tab: 'pet', name: '털모자', price: 200, wear: { petAccessory: 'BEANIE' }, preview: { type: 'petAccessory', item: 'BEANIE' }, addedOn: '2026-11-20', sold: 55 },
  { id: 'pet-scarf', tab: 'pet', name: '목도리', price: 180, wear: { petAccessory: 'SCARF' }, preview: { type: 'petAccessory', item: 'SCARF' }, addedOn: '2026-11-20', sold: 25 },

  { id: 'room-garland', tab: 'room', sub: 'furniture', name: '가랜드', price: 250, wear: { furniture: 'GARLAND' }, preview: { type: 'furniture', item: 'GARLAND' }, addedOn: '2026-12-15', sold: 35 },
  { id: 'room-frame-photo', tab: 'room', sub: 'furniture', name: '사진 액자', price: 180, wear: { furniture: 'FRAME_PHOTO' }, preview: { type: 'furniture', item: 'FRAME_PHOTO' }, addedOn: '2026-11-10', sold: 70 },
  { id: 'room-frame-heart', tab: 'room', sub: 'furniture', name: '하트 액자', price: 150, wear: { furniture: 'FRAME_HEART' }, preview: { type: 'furniture', item: 'FRAME_HEART' }, addedOn: '2026-11-10', sold: 95 },
  { id: 'room-shelf', tab: 'room', sub: 'furniture', name: '책 선반', price: 300, wear: { furniture: 'SHELF_BOOKS' }, preview: { type: 'furniture', item: 'SHELF_BOOKS' }, addedOn: '2026-11-10', sold: 45 },
  { id: 'room-lamp', tab: 'room', sub: 'furniture', name: '스탠드 조명', price: 350, wear: { furniture: 'FLOOR_LAMP' }, preview: { type: 'furniture', item: 'FLOOR_LAMP' }, addedOn: '2026-12-08', sold: 20 },
  { id: 'room-bed', tab: 'room', sub: 'furniture', name: '침대', price: 500, wear: { furniture: 'BED' }, preview: { type: 'furniture', item: 'BED' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'room-sofa', tab: 'room', sub: 'furniture', name: '소파', price: 450, wear: { furniture: 'SOFA' }, preview: { type: 'furniture', item: 'SOFA' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'room-desk', tab: 'room', sub: 'furniture', name: '책상과 의자', price: 400, wear: { furniture: 'DESK' }, preview: { type: 'furniture', item: 'DESK' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'room-plant-tall', tab: 'room', sub: 'furniture', name: '큰 화분', price: 200, wear: { furniture: 'PLANT_TALL' }, preview: { type: 'furniture', item: 'PLANT_TALL' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'room-clock', tab: 'room', sub: 'furniture', name: '벽시계', price: 150, wear: { furniture: 'CLOCK' }, preview: { type: 'furniture', item: 'CLOCK' }, addedOn: '2026-12-19', sold: 0 },
  { id: 'room-cushion', tab: 'room', sub: 'furniture', name: '방석', price: 100, wear: { furniture: 'CUSHION' }, preview: { type: 'furniture', item: 'CUSHION' }, addedOn: '2026-12-19', sold: 0 },

  { id: 'room-rug', tab: 'room', sub: 'furniture', name: '동그란 러그', price: 0, wear: { furniture: 'RUG_ROUND' }, preview: { type: 'furniture', item: 'RUG_ROUND' }, addedOn: '2026-11-01', sold: 200 },
  { id: 'room-plant', tab: 'room', sub: 'furniture', name: '작은 화분', price: 80, wear: { furniture: 'PLANT_SMALL' }, preview: { type: 'furniture', item: 'PLANT_SMALL' }, addedOn: '2026-12-19', sold: 10 },

  { id: 'room-wall-flower-stripe', tab: 'room', sub: 'wall', name: '꽃 줄무늬 벽지', price: 400, wear: { wall: 'WALL_FLOWER_STRIPE' }, preview: { type: 'wall', item: 'WALL_FLOWER_STRIPE' }, addedOn: '2026-12-11', sold: 18 },
  { id: 'room-floor-long-plank', tab: 'room', sub: 'floor', name: '긴 널판 바닥', price: 400, wear: { floor: 'FLOOR_LONG_PLANK' }, preview: { type: 'floor', item: 'FLOOR_LONG_PLANK' }, addedOn: '2026-11-28', sold: 22 },

  { id: 'snack-1', tab: 'snack', name: '간식 1개', price: 30, snacks: 1, preview: { type: 'icon', name: 'cookie' }, addedOn: '2026-11-01', sold: 300 },
  { id: 'snack-5', tab: 'snack', name: '간식 5개', price: 130, snacks: 5, preview: { type: 'icon', name: 'cookie' }, addedOn: '2026-11-01', sold: 210 },
  { id: 'snack-12', tab: 'snack', name: '간식 12개', price: 290, snacks: 12, preview: { type: 'icon', name: 'cookie' }, addedOn: '2026-12-10', sold: 60 },

  { id: 'letter-basic', tab: 'letter', name: '기본 편지지', price: 0, preview: { type: 'letter', item: 'BASIC' }, addedOn: '2026-11-01', sold: 150 },
  { id: 'letter-heart', tab: 'letter', name: '하트 편지지', price: 100, once: { price: 20 }, preview: { type: 'letter', item: 'HEART' }, addedOn: '2026-12-14', sold: 15 },
  { id: 'letter-snow', tab: 'letter', name: '눈 오는 날 편지지', price: 120, once: { price: 25 }, preview: { type: 'letter', item: 'SNOW' }, addedOn: '2026-12-16', sold: 8 },
]

// 처음부터 가진 아이템 (기본 캐릭터 옷 · 기본 편지지). 서버에서는 보유 표에서 가져온다
// 동그란 러그는 기본 방에 깔려 있는 가구라 처음부터 준다.
const owned = new Set([
  'hair-bob', 'hair-short', 'outfit-tee', 'bottom-shorts', 'room-rug', 'letter-basic',
  // 서버 없이 꾸미기를 바로 해 보려고 처음부터 준다
  'dress-sky', 'shoes-sneakers', 'acc-hairpin', 'pet-ribbon', 'pet-beanie', 'pet-scarf',
  'hair-long', 'hair-bun', 'hair-curly', 'outfit-hoodie', 'outfit-shirt', 'outfit-knit', 'bottom-pants', 'bottom-skirt',
  'shoes-loafers', 'shoes-boots', 'acc-glasses', 'acc-ribbon',
  'room-wall-flower-stripe', 'room-floor-long-plank',
  'room-plant', 'room-bed', 'room-sofa', 'room-desk', 'room-plant-tall', 'room-clock', 'room-cushion',
])

// 서버의 일회용 상품 code는 영구 소장 code 뒤에 -once가 붙는다 (Item.ONE_TIME_SUFFIX)
const ONCE = '-once'
const stock = new Map() // 서버 없이 쓰는 일회용 남은 장수. 편지지 id → 장수

/** 장바구니 · 구매에서 쓰는 일회용 상품. 일회용이 없는 상품이면 undefined */
export const oneTimeOf = (item) =>
  item?.once && { ...item, id: `${item.id}${ONCE}`, name: `${item.name} (일회용)`, price: item.once.price, once: undefined, consumable: true }

/** 상품 목록에서 id로 찾는다. 일회용 id도 된다 */
export const findShopItem = (items, id) =>
  id.endsWith(ONCE) ? oneTimeOf(items.find((it) => it.id === id.slice(0, -ONCE.length))) : items.find((it) => it.id === id)

/** 서버 없이 편지를 보낼 때 일회용 편지지를 1장 쓴다 */
export function useMockPaper(id) {
  if (!owned.has(id) && stock.get(id) > 0) stock.set(id, stock.get(id) - 1)
}

function daysSince(date, today) {
  return Math.floor((Date.parse(today) - Date.parse(date)) / 86400000)
}

function toShopItem(item, today) {
  return {
    ...item,
    owned: !item.snacks && owned.has(item.id),
    count: stock.get(item.id) ?? 0,
    isNew: daysSince(item.addedOn, today) <= NEW_DAYS,
  }
}

// 앱에 그림이 없는 새 아이템은 그릴 수 없어 목록에서 뺀다
function fromServer({ code, category, subCategory, name, price, snacks, owned, isNew, soldCount }) {
  const local = CATALOG.find((it) => it.id === code)
  if (!local) return []
  return [{ ...local, tab: category.toLowerCase(), sub: subCategory?.toLowerCase(), name, price, snacks: snacks || undefined, owned, isNew, sold: soldCount }]
}

/** 서버의 코인 · 간식 수. 서버 주소가 없으면 null (지금 값을 그대로 쓴다) */
export async function fetchWallet() {
  if (!hasServer) return null
  const home = await request('GET', '/api/home')
  return { coins: home.coins, snacks: home.pet.snacks }
}

const SERVER_CODES = {
  NOT_ENOUGH_COINS: 'NOT_ENOUGH_COINS',
  ITEM_ALREADY_OWNED: 'OWNED',
  ITEM_NOT_FOUND: 'NOT_FOUND',
  ITEM_NOT_ON_SALE: 'NOT_FOUND',
  NETWORK: 'NETWORK',
}

async function purchaseOnServer(lines, total, wallet) {
  const items = lines.map(({ item, quantity }) => ({ code: item.id, quantity }))
  try {
    const { coins, snacks } = await request('POST', '/api/shop/purchase', { items })
    return { itemIds: items.map((it) => it.code), coins, snacks }
  } catch (e) {
    if (!(e instanceof ApiError)) throw e
    throw new ShopError(SERVER_CODES[e.code] ?? 'PURCHASE_FAILED', { lack: Math.max(0, total - wallet.coins) })
  }
}

export class ShopError extends Error {
  /** @param {'NOT_ENOUGH_COINS'|'OWNED'|'NOT_FOUND'|'NETWORK'|'NOT_READY'|'PURCHASE_CANCELLED'|'PURCHASE_FAILED'} code */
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
  if (hasServer) {
    const rows = await request('GET', '/api/shop/items')
    // 일회용 상품은 따로 보여주지 않고 같은 편지지에 붙인다
    return rows.flatMap(fromServer).map((item) => {
      const once = rows.find((row) => row.code === `${item.id}${ONCE}`)
      return { ...item, once: once && { price: once.price }, count: once?.count ?? 0 }
    })
  }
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
      !(affordableOnly && (item.owned || (item.once?.price ?? item.price) > coins)),
  )
  // 같은 값이면 많이 팔린 순으로
  return list.sort((a, b) => (SORTERS[sort] ?? SORTERS.new)(a, b) || b.sold - a.sold)
}

/** 간식처럼 여러 번 살 수 있는 상품을 한 번에 담을 수 있는 개수 */
export const MAX_QUANTITY = 99

export const cartTotal = (lines) => lines.reduce((sum, { item, quantity }) => sum + item.price * quantity, 0)

/**
 * 아이템 구매. 하나라도 살 수 없으면 아무것도 사지 않고 ShopError
 * @param {Array<{ item: object, quantity: number }>} lines 살 상품과 개수 (간식만 2개 이상)
 * @param {{ coins: number, snacks: number }} wallet 지금 코인 · 간식 수
 * @returns {Promise<{ coins: number, snacks: number, itemIds: string[] }>}
 */
export async function purchaseItems(lines, wallet) {
  const total = cartTotal(lines)
  if (hasServer) return purchaseOnServer(lines, total, wallet)
  await wait()
  const found = lines.map(({ item, quantity }) => ({ item: findShopItem(CATALOG, item.id), quantity }))
  if (found.some(({ item }) => !item)) throw new ShopError('NOT_FOUND')
  if (found.some(({ item }) => !item.snacks && owned.has(item.id))) throw new ShopError('OWNED')
  if (wallet.coins < total) throw new ShopError('NOT_ENOUGH_COINS', { lack: total - wallet.coins })
  found.forEach(({ item, quantity }) => {
    if (item.consumable) {
      const paper = item.id.slice(0, -ONCE.length)
      stock.set(paper, (stock.get(paper) ?? 0) + quantity)
    } else if (!item.snacks) owned.add(item.id)
  })
  return {
    itemIds: found.map(({ item }) => item.id),
    coins: wallet.coins - total,
    snacks: wallet.snacks + found.reduce((sum, { item, quantity }) => sum + (item.snacks ?? 0) * quantity, 0),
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
  // 가짜로 충전하면 서버에는 없는 코인이 보이므로 서버를 쓸 때는 막는다
  if (hasServer) throw new ShopError('NOT_READY')
  // TODO(DL-25): 스토어 인앱 결제 → 서버가 영수증을 확인한 뒤 코인 지급
  await wait(700)
  const added = product.coins + product.bonus
  return { coins: coins + added, added }
}
