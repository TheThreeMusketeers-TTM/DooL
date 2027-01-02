// 방 그림을 화면에 맞추는 계산 (렌더링 라이브러리와 무관한 순수 계산)
// 방 그림은 도트 그림이라 잘리지 않게 통째로 넣고, 도트 하나가 실제 화면 픽셀 정수 개가 되도록 배율을 맞춘다.
// 방 그림보다 화면이 넓거나 길면, 남는 칸은 방 그림의 줄·칸을 이어 붙여 채운다 (위는 벽, 아래는 바닥, 양옆은 가장자리).

import { addShadeSwap, swapPixels } from '../../pixel/compose.js'

export const ROOM_WIDTH = 128
export const ROOM_HEIGHT = 184

// 방 그림 안의 좌표 (방 그림 왼쪽 위가 0,0)
export const FLOOR_Y = 166 // 캐릭터 발이 닿는 줄
// 위쪽을 채울 때 반복할 벽 줄 (20~39줄). 벽지 무늬가 세로 20줄마다 반복되므로 20줄을 통째로 돌려 쓴다
const WALL_SAMPLE_FROM = 20
export const WALL_PATTERN_PERIOD = 20
const MAX_FLOOR_BELOW = 40 // 방 그림 아래로 이어 붙일 바닥 줄 최대 개수

// 바닥 나무판 무늬는 12줄마다 반복된다. 방 그림 아래 k번째 줄에 쓸 방 그림의 줄 번호
export function floorRow(k) {
  const m = (51 + k) % 12
  return m < 6 ? 145 + m : 133 + m
}

/**
 * 주어진 영역 안에 방 그림이 잘리지 않게 들어가는 크기를 돌려준다.
 * @param {number} areaWidth  영역 가로 (dp)
 * @param {number} areaHeight 영역 세로 (dp)
 * @param {number} pixelRatio 기기 픽셀 비율 (PixelRatio.get())
 * @returns {{ scale: number, width: number, height: number }} scale은 도트 하나의 dp 크기
 */
export function fitRoom(areaWidth, areaHeight, pixelRatio = 1) {
  if (areaWidth <= 0 || areaHeight <= 0) return { scale: 0, width: 0, height: 0 }

  const fit = Math.min(areaWidth / ROOM_WIDTH, areaHeight / ROOM_HEIGHT)
  // 도트 하나 = 실제 픽셀 정수 개. 내림이라 영역을 넘지 않는다. 너무 작은 화면이면 그냥 맞춘다.
  const devicePixels = Math.floor(fit * pixelRatio)
  const scale = devicePixels >= 1 ? devicePixels / pixelRatio : fit

  return { scale, width: ROOM_WIDTH * scale, height: ROOM_HEIGHT * scale }
}

/**
 * 영역을 꽉 채우는 장면의 크기와 위치.
 * @param {number} [maxBelow] 방 그림 아래로 이어 붙일 바닥 줄의 최대 개수. 남는 높이는 위쪽 벽이 된다
 * @returns {{ scale, cols, rows, artX, artY, left, top }}
 *   cols·rows: 장면 전체의 도트 수, artX·artY: 장면 안에서 방 그림이 놓이는 도트 위치,
 *   left·top: 영역 안에서 장면 왼쪽 위의 dp 위치 (장면이 영역보다 도트 1칸 미만 클 수 있어 가운데·아래로 맞춘다)
 */
export function sceneLayout(areaWidth, areaHeight, pixelRatio = 1, maxBelow = MAX_FLOOR_BELOW) {
  const { scale } = fitRoom(areaWidth, areaHeight, pixelRatio)
  if (!scale) return null

  const cols = Math.max(ROOM_WIDTH, Math.ceil(areaWidth / scale - 1e-6))
  const rows = Math.max(ROOM_HEIGHT, Math.ceil(areaHeight / scale - 1e-6))
  const below = Math.min(rows - ROOM_HEIGHT, maxBelow)

  return {
    scale,
    cols,
    rows,
    artX: Math.floor((cols - ROOM_WIDTH) / 2),
    artY: rows - ROOM_HEIGHT - below,
    left: (areaWidth - cols * scale) / 2,
    top: areaHeight - rows * scale,
  }
}

// 양옆을 채울 때 무늬를 찾는 구역. 방 그림 오른쪽 절반은 창문 없이 벽·바닥 무늬만 있다.
const PATTERN_FROM = 64
const MAX_PERIOD = 32

// 한 줄에서 PATTERN_FROM 오른쪽 구역이 몇 칸마다 반복되는지 찾는다. 반복이 없으면 0
export function rowPeriod(art, row) {
  const at = (x) => (row * art.width + x) * 4
  const same = (a, b) =>
    art.data[a] === art.data[b] &&
    art.data[a + 1] === art.data[b + 1] &&
    art.data[a + 2] === art.data[b + 2] &&
    art.data[a + 3] === art.data[b + 3]

  for (let p = 1; p <= MAX_PERIOD; p++) {
    let ok = true
    for (let x = PATTERN_FROM; x + p < ROOM_WIDTH && ok; x++) ok = same(at(x), at(x + p))
    if (ok) return p
  }
  return 0
}

// 바닥 무늬는 12줄마다 같다. 반복 무늬가 안 보이는 아래쪽 줄을 양옆으로 채울 때는 위쪽의 같은 무늬 줄을 쓴다.
// (예전 방 그림은 러그가 바닥을 가로질렀다. 러그는 이제 가구라 방 그림에는 없다)
const FLOOR_PATTERN_LAST = 150
const FLOOR_PATTERN_PERIOD = 12

function sideRow(art, row, periods) {
  let target = row
  if (rowPeriodCached(art, row, periods) === 0 && row > FLOOR_PATTERN_LAST) {
    target = row - FLOOR_PATTERN_PERIOD * Math.ceil((row - FLOOR_PATTERN_LAST) / FLOOR_PATTERN_PERIOD)
  }
  return { row: target, period: rowPeriodCached(art, target, periods) }
}

function rowPeriodCached(art, row, periods) {
  if (!periods.has(row)) periods.set(row, rowPeriod(art, row))
  return periods.get(row)
}

// 방 그림 밖의 칸 v(음수이거나 128 이상)에 쓸 방 그림의 칸. 그 줄의 반복 간격으로 무늬를 이어 간다.
function sideColumn(v, period) {
  if (!period) return Math.min(ROOM_WIDTH - 1, Math.max(0, v))
  const base = ROOM_WIDTH - period
  return base + ((((v - base) % period) + period) % period)
}

/**
 * 방 그림 픽셀을 장면 크기로 늘린다. 위쪽은 벽 줄, 아래쪽은 바닥 줄을 이어 붙이고,
 * 양옆은 그 줄의 반복 무늬를 이어 간다 (반복이 없는 줄은 가장자리 칸을 늘린다).
 * @param {{ data: Uint8Array, width: number, height: number }} art 방 그림 (128×184, RGBA)
 * @param {{ cols, rows, artX, artY }} scene sceneLayout() 결과
 * @returns {{ data: Uint8Array, width: number, height: number }}
 */
export function extendRoom(art, { cols, rows, artX, artY }) {
  const out = new Uint8Array(cols * rows * 4)
  const periods = new Map()

  for (let y = 0; y < rows; y++) {
    const ay = y - artY
    let srcRow
    if (ay < 0) srcRow = WALL_SAMPLE_FROM + (((ay % WALL_PATTERN_PERIOD) + WALL_PATTERN_PERIOD) % WALL_PATTERN_PERIOD)
    else if (ay < ROOM_HEIGHT) srcRow = ay
    else srcRow = floorRow(ay - ROOM_HEIGHT)
    const side = sideRow(art, srcRow, periods)

    for (let x = 0; x < cols; x++) {
      const v = x - artX
      const inside = v >= 0 && v < ROOM_WIDTH
      const srcCol = inside ? v : sideColumn(v, side.period)
      const s = ((inside ? srcRow : side.row) * art.width + srcCol) * 4
      const d = (y * cols + x) * 4
      out[d] = art.data[s]
      out[d + 1] = art.data[s + 1]
      out[d + 2] = art.data[s + 2]
      out[d + 3] = art.data[s + 3]
    }
  }

  return { data: out, width: cols, height: rows }
}

// 벽·바닥 색 바꾸기. 방 그림에서 벽(윗벽 · 아래 판자 · 걸레받이)과 바닥 나무판에 쓴 색을 기준색 하나에 대한
// 밝기 비율로 보고, 사용자 색에 같은 비율을 곱한다. 무늬와 명암은 그대로 남고 색만 바뀐다. 창문은 그대로 둔다
export const DEFAULT_WALL_COLOR = '#FCFCFC'
export const DEFAULT_FLOOR_COLOR = '#E3C7A2'
const WALL_SHADES = ['#FCFCFC', '#EFEFEF', '#E3E3E1', '#F5F5F4', '#EBEBEA', '#DEDEDC', '#C6C6C4']
const FLOOR_SHADES = ['#E3C7A2', '#D2B088', '#C29C70']

/** 기본색이면 null (바꿀 게 없음) */
export function roomColorTable(wallColor = DEFAULT_WALL_COLOR, floorColor = DEFAULT_FLOOR_COLOR) {
  const wall = wallColor.toUpperCase() !== DEFAULT_WALL_COLOR
  const floor = floorColor.toUpperCase() !== DEFAULT_FLOOR_COLOR
  if (!wall && !floor) return null
  const table = new Map()
  if (wall) addShadeSwap(table, WALL_SHADES, DEFAULT_WALL_COLOR, wallColor)
  if (floor) addShadeSwap(table, FLOOR_SHADES, DEFAULT_FLOOR_COLOR, floorColor)
  return table
}

/** 방 그림 픽셀의 벽·바닥 색을 바꾼 새 픽셀 */
export function recolorRoom(art, wallColor, floorColor) {
  return swapPixels(art, roomColorTable(wallColor, floorColor))
}

// 벽지·바닥 무늬. 무늬 그림(타일)을 방 그림의 윗벽과 바닥에 반복해서 깐다.
// 윗벽: 0~109줄에서 벽 색(WALL_FILL)으로 칠한 칸 중 오른쪽 위 구석과 이어진 칸 (창문 틀이 같은 흰색이라 색만으로는 못 고른다)
// 바닥: 134줄부터 바닥 색(FLOOR_SHADES)으로 칠한 칸 (133줄은 걸레받이 그림자라 둔다)
// 무늬는 윗벽은 0줄, 바닥은 134줄을 기준으로 반복한다. 방 그림을 화면에 맞춰 늘릴 때(extendRoom) 무늬가 이어지도록
// 벽지 타일 세로는 20의 약수, 바닥 타일 세로는 12의 약수, 가로는 둘 다 32칸 이하로 그린다.
// 타일 색도 기본 벽·바닥 색에 대한 비율로 보고 사용자 색을 곱한다 (무늬는 남고 색만 바뀐다)
const WALL_BOTTOM = 110
const FLOOR_TOP = 134
const WALL_FILL = ['#FCFCFC', '#EFEFEF']

const key = (data, i) => (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
const hexKey = (hex) => parseInt(hex.slice(1), 16)

// 윗벽 칸 표시 (방 그림 칸 수만큼, 1 = 벽지를 바를 칸)
function wallMask(art) {
  const fill = new Set(WALL_FILL.map(hexKey))
  const mask = new Uint8Array(art.width * art.height)
  const stack = [art.width - 1] // 오른쪽 위 구석
  while (stack.length) {
    const p = stack.pop()
    if (mask[p]) continue
    const x = p % art.width
    const y = (p - x) / art.width
    if (y >= WALL_BOTTOM || !fill.has(key(art.data, p * 4))) continue
    mask[p] = 1
    if (x > 0) stack.push(p - 1)
    if (x < art.width - 1) stack.push(p + 1)
    if (y > 0) stack.push(p - art.width)
    stack.push(p + art.width)
  }
  return mask
}

// 타일 색을 사용자 색에 맞춘 새 타일 (기본 색이면 그대로)
function tintTile(tile, base, color) {
  if (!color || color.toUpperCase() === base) return tile
  const shades = new Set()
  for (let i = 0; i < tile.data.length; i += 4) if (tile.data[i + 3]) shades.add('#' + key(tile.data, i).toString(16).padStart(6, '0'))
  return swapPixels(tile, addShadeSwap(new Map(), [...shades], base, color))
}

function copyTile(out, i, tile, tx, ty) {
  const s = (ty * tile.width + tx) * 4
  out[i] = tile.data[s]
  out[i + 1] = tile.data[s + 1]
  out[i + 2] = tile.data[s + 2]
  out[i + 3] = 255
}

/**
 * 방 그림에 벽·바닥 색과 벽지·바닥 무늬를 입힌 새 픽셀. 무늬가 없으면 색만 바꾼다
 * @param {{ data, width, height }} art 방 그림 (128×184)
 * @param {{ wallColor?, floorColor?, wallTile?, floorTile? }} options 타일은 무늬 그림 픽셀 ({ data, width, height })
 */
export function decorateRoom(art, { wallColor, floorColor, wallTile, floorTile } = {}) {
  const colored = recolorRoom(art, wallColor, floorColor)
  if (!wallTile && !floorTile) return colored

  const data = new Uint8Array(colored.data)
  if (wallTile) {
    const tile = tintTile(wallTile, DEFAULT_WALL_COLOR, wallColor)
    const mask = wallMask(art)
    for (let p = 0; p < mask.length; p++) {
      if (!mask[p]) continue
      const x = p % art.width
      copyTile(data, p * 4, tile, x % tile.width, ((p - x) / art.width) % tile.height)
    }
  }
  if (floorTile) {
    const tile = tintTile(floorTile, DEFAULT_FLOOR_COLOR, floorColor)
    const floor = new Set(FLOOR_SHADES.map(hexKey))
    for (let y = FLOOR_TOP; y < art.height; y++) {
      for (let x = 0; x < art.width; x++) {
        const i = (y * art.width + x) * 4
        if (floor.has(key(art.data, i))) copyTile(data, i, tile, x % tile.width, (y - FLOOR_TOP) % tile.height)
      }
    }
  }
  return { ...colored, data }
}

// 캐릭터·펫 자리 (방 그림 좌표). 캐릭터는 24×32, 펫은 20×20이고 그림 왼쪽 위 기준이다.
// 펫 그림은 20칸 중 1~16칸에 그려져 있어 x=55에 둬야 가운데(64)에 온다.
// menu는 눌렀을 때 뜨는 동그라미 버튼의 아래쪽 가운데 자리 (내 캐릭터는 머리 위 가운데, 펫은 두 캐릭터 사이 위)
export const ROOM_SPOTS = {
  me: {
    x: 28,
    y: FLOOR_Y - 32,
    shadow: { x: 30, y: FLOOR_Y, w: 20 },
    label: { x: 40, y: FLOOR_Y + 3 },
    menu: { x: 40, y: FLOOR_Y - 36 },
  },
  partner: { x: 76, y: FLOOR_Y - 32, shadow: { x: 78, y: FLOOR_Y, w: 20 }, label: { x: 88, y: FLOOR_Y + 3 } },
  pet: {
    x: 55,
    y: FLOOR_Y + 4 - 20,
    shadow: { x: 56, y: FLOOR_Y + 4, w: 16 },
    label: { x: 64, y: FLOOR_Y + 5 },
    // 눌렀을 때의 넓은 이름표는 캐릭터 이름표와 겹치지 않게 더 아래에 둔다
    openLabel: { x: 64, y: FLOOR_Y + 11 },
    menu: { x: 64, y: FLOOR_Y - 28 },
  },
}

// 함께 사는 펫 두 마리의 자리 (두 캐릭터 바깥쪽)
export const COMPANION_SPOTS = [9, 99].map((x) => ({
  x,
  y: FLOOR_Y + 4 - 20,
  shadow: { x: x + 1, y: FLOOR_Y + 4, w: 16 },
  label: { x: x + 9, y: FLOOR_Y + 5 },
}))

/** 가구 그림이 캐릭터나 펫이 서 있는 자리와 겹치는지. companions는 함께 사는 펫 수 */
export function overlapsStanding(f, [w, h], companions = 0) {
  const pets = [ROOM_SPOTS.pet, ...COMPANION_SPOTS.slice(0, companions)]
  const boxes = [
    ...[ROOM_SPOTS.me, ROOM_SPOTS.partner].map(({ x, y }) => ({ x, y, w: 24, h: 32 })),
    ...pets.map(({ x, y }) => ({ x, y, w: 20, h: 20 })),
  ]
  return boxes.some((b) => f.x < b.x + b.w && f.x + w > b.x && f.y < b.y + b.h && f.y + h > b.y)
}

// 발밑 그림자: 가운데 2줄 + 아래 넓은 1줄 (방 그림 좌표의 사각형 목록)
export function shadowRects({ x, y, w }) {
  return [
    { x: x + 2, y: y - 1, w: w - 4, h: 2 },
    { x, y, w, h: 1 },
  ]
}

// 가구는 겹침 순서(z)가 작은 것부터, 같으면 아래(y가 큰 것)에 있는 것을 나중에 그린다
export function sortFurniture(items) {
  return [...items].sort((a, b) => (a.z ?? 0) - (b.z ?? 0) || a.y - b.y)
}

/** 캐릭터보다 앞에 그리는 가구인지. 직접 고른 layer가 있으면 그대로, 없으면 위치로 정한다 */
export function isInFront(f, heightOf, flat = new Set()) {
  if (f.layer) return f.layer === 'FRONT'
  return !flat.has(f.item) && f.y + heightOf(f.item) > FLOOR_Y
}

/**
 * 가구를 캐릭터 뒤에 그릴 것과 앞에 그릴 것으로 나눈다. 둘 다 겹침 순서(sortFurniture)대로다.
 * 가구 아래 끝이 캐릭터 발 줄(FLOOR_Y)보다 아래로 내려오면 캐릭터보다 앞에 있는 가구로 보고 앞에 그린다.
 * 벽에 거는 가구나 캐릭터 뒤쪽 바닥에 놓은 가구는 뒤에 그린다. 러그처럼 바닥에 까는 가구(flat)는 언제나 뒤에 그린다.
 * @param {Array} items 놓인 가구 [{ item, x, y, z }]
 * @param {(item: string) => number} heightOf 가구 그림 세로 칸 수
 * @param {Set<string>} [flat] 바닥에 까는 가구 이름
 * @returns {{ back: Array, front: Array }}
 */
export function splitFurniture(items, heightOf, flat = new Set()) {
  const back = []
  const front = []
  for (const f of sortFurniture(items)) {
    if (isInFront(f, heightOf, flat)) front.push(f)
    else back.push(f)
  }
  return { back, front }
}
