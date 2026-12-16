// 레이어 합성 · 기준색 치환 (렌더링 라이브러리와 무관한 순수 계산)
// 픽셀 데이터는 { data: Uint8Array(RGBA, 알파 비곱셈), width, height } 형태로 다룬다.

import { DEFAULT_COLORS, buildSwapTable } from './palette.js'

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

// 레이어들을 아래 → 위 순서로 겹친다. swapTable이 있으면 각 레이어의 기준색을 먼저 바꾼 뒤 겹친다.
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

  return out
}
