import { hasServer, request } from './client.js'
import { saveRoom } from './home.js'
import { fetchShopItems } from './shop.js'

// 꾸미기. 서버 주소가 없으면 서버에 보내지 않고 성공한 것처럼 돌려준다.

const FAKE_DELAY_MS = 400

// 캐릭터 꾸미기 세부 종류 → 그리는 레이어. 원피스는 상의(outfit)에 같이 들어간다. 몸은 성별 · 피부색을 고른다
export const CHARACTER_SLOTS = [
  { key: 'body', label: '몸', layer: 'body', color: 'skinColor' },
  { key: 'hair', label: '헤어', layer: 'hair', color: 'hairColor' },
  { key: 'top', label: '상의', layer: 'outfit', color: 'outfitColor' },
  { key: 'bottom', label: '하의', layer: 'bottom' },
  { key: 'shoes', label: '신발', layer: 'shoes' },
  { key: 'accessory', label: '액세서리', layer: 'accessory' },
]

export const BODIES = [
  { key: 'FEMALE', label: '여성' },
  { key: 'MALE', label: '남성' },
]

// 몸을 바꿀 때 새 몸에 맞지 않는 옷 대신 입히는 기본 옷 (모두 처음부터 가진 아이템)
export const BODY_DEFAULTS = {
  FEMALE: { hair: 'BOB', outfit: 'TEE_FEMALE', bottom: 'SHORTS' },
  MALE: { hair: 'SHORT', outfit: 'TEE_MALE', bottom: 'SHORTS' },
}

/**
 * 이 아이템을 그 몸에 입힐 때의 그림 키. 몸에 맞지 않으면 null.
 * wear.items가 있으면 몸마다 그림이 따로 있는 옷이라 그 몸의 그림을 쓴다 (상품 하나로 남녀 둘 다 입는다).
 * wear.body가 있으면 그 몸 전용, 둘 다 없으면 누구나 입는다.
 */
export function wearItemFor(wear, body) {
  if (wear.items) return wear.items[body] ?? null
  if (wear.body && wear.body !== body) return null
  return wear.item
}

/**
 * 몸을 바꾼 착용 정보. 새 몸에 맞는 아이템은 그대로 두고, 몸마다 그림이 있는 옷은 새 몸의 그림으로,
 * 맞지 않는 아이템은 기본 옷으로 바꾼다.
 * @param {object} parts 지금 착용
 * @param {string} body 새 몸
 * @param {Array} characterItems 가진 캐릭터 아이템 (wear로 맞는 몸을 안다)
 */
export function changeBody(parts, body, characterItems) {
  // 그림 키 → 그 그림을 가진 아이템의 wear
  const wearOf = new Map()
  for (const { wear } of characterItems) {
    for (const item of wear.items ? Object.values(wear.items) : [wear.item]) wearOf.set(`${wear.layer}|${item}`, wear)
  }
  const next = { body }
  for (const [layer, item] of Object.entries(parts)) {
    if (layer === 'body' || !item) continue
    const wear = wearOf.get(`${layer}|${item}`)
    next[layer] = wear ? wearItemFor(wear, body) ?? BODY_DEFAULTS[body][layer] ?? null : item
  }
  for (const [layer, item] of Object.entries(BODY_DEFAULTS[body])) if (next[layer] === undefined && item) next[layer] = item
  return next
}

export const ROOM_SLOTS = [
  { key: 'furniture', label: '가구' },
  { key: 'wall', label: '벽지' },
  { key: 'floor', label: '바닥' },
]

// 기본 방(창문 하나 있는 흰 방)의 벽지·바닥. 누구나 가지고 있다
export const DEFAULT_WALL = 'WALL_BASIC'
export const DEFAULT_FLOOR = 'FLOOR_BASIC'

// 고를 수 있는 색 (기준색이 이 색으로 바뀐다)
export const HAIR_COLORS = ['#2B2A33', '#4A3328', '#794B36', '#A0673F', '#D9A066', '#EAD7A8', '#C9504F', '#8E7FA8']
export { SKIN_PRESETS as SKIN_COLORS } from '../pixel/palette.js'
// 벽 · 바닥 색. 첫 색이 기본 방 색이다
export const WALL_COLORS = ['#FCFCFC', '#FFF3DF', '#FDE5E5', '#E4F2E4', '#E2EEF9', '#ECE6F7', '#F1E2C6', '#D7D9DE']
export const FLOOR_COLORS = ['#E3C7A2', '#C99A6B', '#9C6B45', '#EBDCC4', '#C3C7CC', '#8F8A86', '#DDB5A2', '#B7C9A9']
export const OUTFIT_COLORS = ['#FFFFFF', '#F6C3D0', '#FFE08A', '#BFE3C0', '#B9D8F2', '#CFC8EE', '#6B6B7B', '#E98AA6']

/**
 * 가진 꾸미기 아이템. 상점의 보유 정보에서 꾸밀 수 있는 것만 골라 종류별로 나눈다.
 * 캐릭터 아이템은 몸 구분 없이 다 주고, 화면에서 지금 몸에 맞는 것만 보여준다 (wearItemFor).
 * @param {string} today 'YYYY-MM-DD'
 * @returns {Promise<{ character: Object<string, Array>, pet: Array, room: Object<string, Array> }>}
 *   각 아이템: { id, name, preview, wear }
 */
export async function fetchWardrobe(today) {
  // 상점 목록의 보유 표시로 고른다
  const items = (await fetchShopItems(today)).filter((item) => item.owned && item.wear)
  const pick = ({ id, name, preview, wear }) => ({ id, name, preview, wear })

  const character = Object.fromEntries(CHARACTER_SLOTS.map((slot) => [slot.key, []]))
  const room = Object.fromEntries(ROOM_SLOTS.map((slot) => [slot.key, []]))
  const pet = []
  for (const item of items) {
    if (item.tab === 'character') character[item.sub]?.push(pick(item))
    else if (item.tab === 'pet') pet.push(pick(item))
    else if (item.tab === 'room' && room[item.sub]) room[item.sub].push(pick(item))
  }
  return { character, pet, room }
}

const ROOM_KEYS = ['wall', 'floor', 'wallColor', 'floorColor', 'furniture']

/**
 * 꾸미기 저장. 바뀐 값만 넘긴다. 캐릭터 · 펫 소품 · 방을 차례로 보내고, 하나가 저장될 때마다 onSaved(저장된 값)를 부른다.
 * 중간에 실패하면 오류를 던지고, 그 전에 저장된 것은 그대로 남는다.
 * @param {{ character?: { parts, colors }, petAccessory?: string|null, furniture?: Array, wall?: string, floor?: string, wallColor?: string, floorColor?: string }} changes
 * @param {(saved: object) => void} onSaved
 */
export async function saveDecor(changes, onSaved) {
  if (!hasServer) {
    await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
    return onSaved({ ...changes })
  }
  if (changes.character) onSaved({ character: await request('PUT', '/api/characters/me', changes.character) })
  if (changes.petAccessory !== undefined) {
    const pet = await request('PUT', '/api/pets/me/accessory', { accessory: changes.petAccessory })
    onSaved({ petAccessory: pet.accessory })
  }
  const room = Object.fromEntries(ROOM_KEYS.filter((key) => changes[key] !== undefined).map((key) => [key, changes[key]]))
  if (Object.keys(room).length) onSaved(await saveRoom(room))
}
