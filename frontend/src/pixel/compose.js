// 레이어 합성 · 기준색 치환 (렌더링 라이브러리와 무관한 순수 계산)
// 픽셀 데이터는 { data: Uint8Array(RGBA, 알파 비곱셈), width, height } 형태로 다룬다.

import { DEFAULT_COLORS, OUTLINE_COLOR, buildSwapTable } from './palette.js'

// 사용자 색에서 빠진 값은 기본색으로 채우고 대문자로 맞춘다 (캐시 키가 흔들리지 않게)
export function resolveColors(colors = {}) {
  const resolved = {}
  for (const key of Object.keys(DEFAULT_COLORS)) {
    resolved[key] = String(colors[key] || DEFAULT_COLORS[key]).toUpperCase()
  }
  return resolved
}

// palette.js의 치환표('r,g,b' → [r,g,b])를 픽셀 루프에서 쓰기 좋게 숫자 키로 바꾼다
export function buildNumericSwapTable(colors) {
  const table = new Map()
  for (const [key, rgb] of buildSwapTable(colors)) {
    const [r, g, b] = key.split(',').map(Number)
    table.set((r << 16) | (g << 8) | b, rgb)
  }
  return table
}

/**
 * 명암 색 묶음을 다른 색으로 칠하는 치환표를 table에 더한다.
 * shades는 그림에서 한 부분(벽, 화분 등)을 칠한 색들이고 base는 그중 기준이 되는 색이다.
 * 각 색을 base에 대한 밝기 비율로 보고 color에 같은 비율을 곱하므로, 무늬와 명암은 남고 색만 바뀐다.
 */
export function addShadeSwap(table, shades, base, color) {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const from = rgb(base)
  const to = rgb(color)
  for (const shade of shades) {
    const c = rgb(shade)
    table.set((c[0] << 16) | (c[1] << 8) | c[2], c.map((v, i) => Math.min(255, Math.round((to[i] * v) / Math.max(1, from[i])))))
  }
  return table
}

/** 치환표대로 색을 바꾼 새 픽셀. 표가 비었으면 그대로 */
export function swapPixels(art, table) {
  if (!table || table.size === 0) return art
  const data = new Uint8Array(art.data)
  for (let i = 0; i < data.length; i += 4) {
    const to = table.get((data[i] << 16) | (data[i + 1] << 8) | data[i + 2])
    if (to) [data[i], data[i + 1], data[i + 2]] = to
  }
  return { ...art, data }
}

/** 투명하지 않은 픽셀이 있는 범위. 다 투명하면 null */
export function alphaBounds(data, width, height) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!data[(y * width + x) * 4 + 3]) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

/** 두 범위를 모두 덮는 범위 */
export function unionRect(a, b) {
  if (!a) return b
  if (!b) return a
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }
}

/** 픽셀 데이터에서 rect 부분만 잘라낸다 */
export function cropPixels(data, width, rect) {
  const out = new Uint8Array(rect.w * rect.h * 4)
  for (let y = 0; y < rect.h; y++) {
    const from = ((rect.y + y) * width + rect.x) * 4
    out.set(data.subarray(from, from + rect.w * 4), y * rect.w * 4)
  }
  return { data: out, width: rect.w, height: rect.h }
}

// 테두리를 옆 색의 진한 색으로 바꿀 때 쓰는 값.
// 옆 색을 OUTLINE_DARKEN배로 어둡게 한 뒤, 따뜻한 짙은 갈색(눈동자 색)을 OUTLINE_WARM만큼 섞는다.
// 펫 그림이 몸 색의 진한 색으로 테두리를 그린 것과 맞추려는 것이다
const OUTLINE_DARKEN = 0.5
const OUTLINE_WARM = 0.3
const WARM_DARK = [0x3a, 0x26, 0x22]
const OUTLINE_KEY = parseInt(OUTLINE_COLOR.slice(1), 16)

/** 색 하나로 그 색에 어울리는 테두리 색을 만든다 */
export function outlineFor([r, g, b]) {
  return [r, g, b].map((c, i) => Math.round(c * OUTLINE_DARKEN * (1 - OUTLINE_WARM) + WARM_DARK[i] * OUTLINE_WARM))
}

/**
 * 검은 테두리(OUTLINE_COLOR)를 바로 옆(8방향)에서 가장 많이 닿은 색의 진한 색으로 바꾼다.
 * 머리카락 테두리는 머리색 쪽으로, 옷 테두리는 옷 색 쪽으로 물들어서 펫·방 그림과 어울린다.
 * 옆에 색이 하나도 없는 테두리 점은 그대로 둔다. data를 바로 고친다.
 */
export function softenOutline(data, width, height) {
  const src = data.slice()
  const keyAt = (i) => (src[i] << 16) | (src[i + 1] << 8) | src[i + 2]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      if (src[i + 3] !== 255 || keyAt(i) !== OUTLINE_KEY) continue
      const count = new Map()
      let best = -1
      let bestN = 0
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const j = (ny * width + nx) * 4
          if (src[j + 3] !== 255) continue
          const k = keyAt(j)
          if (k === OUTLINE_KEY) continue
          // 위·아래·옆으로 닿은 색을 대각선보다 더 쳐준다
          const n = (count.get(k) ?? 0) + (dx && dy ? 1 : 2)
          count.set(k, n)
          if (n > bestN) {
            best = k
            bestN = n
          }
        }
      }
      if (best < 0) continue
      const [r, g, b] = outlineFor([(best >> 16) & 255, (best >> 8) & 255, best & 255])
      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
    }
  }
  return data
}

// 레이어들을 아래 → 위 순서로 겹친다. swapTable이 있으면 각 레이어의 기준색을 먼저 바꾼 뒤 겹친다.
// 겹친 뒤 검은 테두리를 옆 색에 맞춘 진한 색으로 바꾼다 (softenOutline)
export function composeLayers(layers, width, height, swapTable = null) {
  const out = new Uint8Array(width * height * 4)

  for (const layer of layers) {
    if (layer.width !== width || layer.height !== height) {
      throw new Error(`스프라이트 크기가 ${width}×${height}가 아닙니다 (${layer.width}×${layer.height})`)
    }
    const src = layer.data
    for (let i = 0; i < out.length; i += 4) {
      const sa = src[i + 3]
      if (sa === 0) continue

      let r = src[i]
      let g = src[i + 1]
      let b = src[i + 2]
      if (swapTable) {
        const swapped = swapTable.get((r << 16) | (g << 8) | b)
        if (swapped) [r, g, b] = swapped
      }

      const da = out[i + 3]
      if (sa === 255 || da === 0) {
        out[i] = r
        out[i + 1] = g
        out[i + 2] = b
        out[i + 3] = sa
        continue
      }

      // 반투명 픽셀: 알파 비곱셈 기준 source-over
      const s = sa / 255
      const d = (da / 255) * (1 - s)
      const a = s + d
      out[i] = Math.round((r * s + out[i] * d) / a)
      out[i + 1] = Math.round((g * s + out[i + 1] * d) / a)
      out[i + 2] = Math.round((b * s + out[i + 2] * d) / a)
      out[i + 3] = Math.round(a * 255)
    }
  }

  return softenOutline(out, width, height)
}
