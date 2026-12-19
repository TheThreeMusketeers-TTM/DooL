// 방 그림을 화면에 맞추는 계산 (렌더링 라이브러리와 무관한 순수 계산)
// 방 그림은 도트 그림이라 잘리지 않게 통째로 넣고, 도트 하나가 실제 화면 픽셀 정수 개가 되도록 배율을 맞춘다.
// 방 그림보다 화면이 넓거나 길면, 남는 칸은 방 그림의 줄·칸을 이어 붙여 채운다 (위는 벽, 아래는 바닥, 양옆은 가장자리).

import { addShadeSwap, swapPixels } from '../../pixel/compose.js'

export const ROOM_WIDTH = 128
export const ROOM_HEIGHT = 184

// 방 그림 안의 좌표 (방 그림 왼쪽 위가 0,0)
export const FLOOR_Y = 166 // 캐릭터 발이 닿는 줄
const WALL_SAMPLE_ROW = 30 // 위쪽을 채울 때 반복할 벽 줄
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
 * @returns {{ scale, cols, rows, artX, artY, left, top }}
 *   cols·rows: 장면 전체의 도트 수, artX·artY: 장면 안에서 방 그림이 놓이는 도트 위치,
 *   left·top: 영역 안에서 장면 왼쪽 위의 dp 위치 (장면이 영역보다 도트 1칸 미만 클 수 있어 가운데·아래로 맞춘다)
 */
export function sceneLayout(areaWidth, areaHeight, pixelRatio = 1) {
  const { scale } = fitRoom(areaWidth, areaHeight, pixelRatio)
  if (!scale) return null

  const cols = Math.max(ROOM_WIDTH, Math.ceil(areaWidth / scale - 1e-6))
  const rows = Math.max(ROOM_HEIGHT, Math.ceil(areaHeight / scale - 1e-6))
  const below = Math.min(rows - ROOM_HEIGHT, MAX_FLOOR_BELOW)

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
    if (ay < 0) srcRow = WALL_SAMPLE_ROW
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
    label: { x: 64, y: FLOOR_Y + 11 },
    menu: { x: 64, y: FLOOR_Y - 28 },
  },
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
