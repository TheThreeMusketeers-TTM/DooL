// 방 가구 배치 계산 (렌더링 라이브러리와 무관한 순수 계산)
// 가구 하나: { item, x, y, flipped, z, color?, layer? }. layer는 캐릭터 앞(FRONT)·뒤(BACK), x·y는 방 그림(128×184) 좌표로 가구 그림의 왼쪽 위, z는 겹침 순서,
// color는 칠할 수 있는 부분의 색 (없으면 기본 색. pixel/furnitureColors.js).
// 가구는 한 개씩 사므로 같은 가구는 방에 하나만 놓는다.

import { ROOM_HEIGHT, ROOM_WIDTH, sortFurniture } from '../home/roomLayout.js'

// 가구 가운데가 방 가운데에서 이만큼(도트) 안으로 들어오면 가운데에 딱 붙인다
export const CENTER_SNAP = 3
export const ROOM_CENTER_X = ROOM_WIDTH / 2
export const ROOM_CENTER_Y = ROOM_HEIGHT / 2

/**
 * 끄는 중인 가구 위치(도트, 소수 가능)를 방 가운데에 맞춘다.
 * @returns {{ x, y, centerX: boolean, centerY: boolean }} centerX: 세로 가운데 선에 붙음, centerY: 가로 가운데 선에 붙음
 */
export function snapToCenter(x, y, w, h, snap = CENTER_SNAP) {
  const cx = Math.round(ROOM_CENTER_X - w / 2)
  const cy = Math.round(ROOM_CENTER_Y - h / 2)
  const centerX = Math.abs(x - cx) <= snap
  const centerY = Math.abs(y - cy) <= snap
  return { x: centerX ? cx : x, y: centerY ? cy : y, centerX, centerY }
}

/** 가구가 방 그림 밖으로 나가지 않게 도트 단위 위치로 맞춘다 */
export function clampPosition(x, y, w, h) {
  return {
    x: Math.min(Math.max(0, Math.round(x)), Math.max(0, ROOM_WIDTH - w)),
    y: Math.min(Math.max(0, Math.round(y)), Math.max(0, ROOM_HEIGHT - h)),
  }
}

// 겹침 순서를 그리는 순서대로 0, 1, 2…로 다시 매긴다
function renumber(sorted) {
  return sorted.map((f, z) => ({ ...f, z }))
}

/** 겹침 순서대로 정렬하고 z를 0부터 다시 매긴 목록 */
export function ordered(list) {
  return renumber(sortFurniture(list))
}

/** 가구를 방 가운데에 맨 앞으로 놓는다. 이미 놓여 있으면 그대로 */
export function placeFurniture(list, item, w, h) {
  if (list.some((f) => f.item === item)) return list
  const { x, y } = clampPosition((ROOM_WIDTH - w) / 2, (ROOM_HEIGHT - h) / 2, w, h)
  const sorted = ordered(list)
  return [...sorted, { item, x, y, flipped: false, z: sorted.length }]
}

/** 가구를 (x, y)로 옮긴다. 방 밖으로 나가지 않게 맞춘다 */
export function moveFurniture(list, item, x, y, w, h) {
  const pos = clampPosition(x, y, w, h)
  return list.map((f) => (f.item === item ? { ...f, ...pos } : f))
}

export function flipFurniture(list, item) {
  return list.map((f) => (f.item === item ? { ...f, flipped: !f.flipped } : f))
}

/** 가구 색을 바꾼다. 기본 색이면 color를 지워서 저장 값을 깔끔하게 둔다 */
export function paintFurnitureItem(list, item, color, baseColor) {
  return list.map((f) => {
    if (f.item !== item) return f
    const { color: _old, ...rest } = f
    return color && color.toUpperCase() !== String(baseColor).toUpperCase() ? { ...rest, color } : rest
  })
}

/** 캐릭터 앞(FRONT)·뒤(BACK)를 직접 정한다 */
export function layerFurniture(list, item, layer) {
  return list.map((f) => (f.item === item ? { ...f, layer } : f))
}

export function removeFurniture(list, item) {
  return ordered(list.filter((f) => f.item !== item))
}

/**
 * 겹침 순서를 한 칸 옮긴다. step 1 = 앞으로(나중에 그림), -1 = 뒤로
 * 맨 앞·맨 뒤면 그대로 둔다.
 */
export function shiftFurniture(list, item, step) {
  const sorted = ordered(list)
  const i = sorted.findIndex((f) => f.item === item)
  const j = i + step
  if (i < 0 || j < 0 || j >= sorted.length) return sorted
  const next = [...sorted]
  ;[next[i], next[j]] = [next[j], next[i]]
  return renumber(next)
}

/** 맨 앞인지 · 맨 뒤인지 (메뉴 버튼을 끄려고) */
export function furnitureEdges(list, item) {
  const sorted = ordered(list)
  const i = sorted.findIndex((f) => f.item === item)
  return { front: i === sorted.length - 1, back: i === 0 }
}
