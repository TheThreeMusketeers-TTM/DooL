// 픽셀 캐릭터 팔레트 규격
// 스프라이트 PNG 안에서 아래 "기준색"으로 칠한 픽셀은 렌더링 시 사용자가 고른 색으로 치환된다.
// 그 외의 색(외곽선, 눈, 볼, 반바지 등)은 PNG에 있는 그대로 그려진다.

export const SPRITE_WIDTH = 24
export const SPRITE_HEIGHT = 32

// 헤어스타일 썸네일: 캐릭터에서 머리 부분만 (y5~20)
export const HEAD_REGION = { x: 0, y: 5, w: 24, h: 16 }

// 펫은 캐릭터와 따로 그리는 20×20 스프라이트 (pet/ 폴더)
export const PET_WIDTH = 20
export const PET_HEIGHT = 20

// 레이어 그리는 순서 (아래 → 위). 몸 → 신발 → 하의 → 의상 → 헤어 → 액세서리
// 신발은 바지 밑단 아래로 보이도록 하의보다 먼저 그린다.
// 액세서리는 머리띠·안경처럼 머리카락 위에 얹는 소품이라 맨 위에 그린다
export const LAYER_ORDER = ['body', 'shoes', 'bottom', 'outfit', 'hair', 'accessory']

// 원피스는 따로 레이어를 두지 않고 의상(outfit) 자리에 그린다. 파일 이름이 DRESS_로 시작하면 원피스이고,
// 원피스를 입으면 하의는 그리지 않는다 (상의와 원피스는 같은 자리라 동시에 입을 수 없다)
export const isDress = (outfitKey) => typeof outfitKey === 'string' && outfitKey.startsWith('DRESS_')

/** 실제로 그릴 레이어별 아이템. 원피스를 입었으면 하의를 뺀다 */
export function visibleParts(parts = {}) {
  if (!isDress(parts.outfit) || !parts.bottom) return parts
  const { bottom, ...rest } = parts
  return rest
}

// 기준색: { 키: { color: PNG에 칠하는 색, from: 사용자 색 종류, shade: 밝기 보정(숫자 또는 [r,g,b]) } }
export const KEY_COLORS = {
  // 피부는 몸 스프라이트의 실제 색을 그대로 기준색으로 쓴다 (기본 피부색일 때 원본과 똑같이 보임)
  SKIN: { color: '#FFD6B0', from: 'skinColor', shade: 0 },
  SKIN_SHADOW: { color: '#F2A98B', from: 'skinColor', shade: [-13, -45, -37] },

  HAIR: { color: '#FF00FF', from: 'hairColor', shade: 0 },
  HAIR_LIGHT: { color: '#FF80FF', from: 'hairColor', shade: 48 },
  HAIR_DARK: { color: '#B000B0', from: 'hairColor', shade: -42 },

  OUTFIT: { color: '#FFFF00', from: 'outfitColor', shade: 0 },
  OUTFIT_DARK: { color: '#B0B000', from: 'outfitColor', shade: -40 },
  OUTFIT_LINE: { color: '#606000', from: 'outfitColor', shade: -85 },
}

// 외곽선은 모든 레이어가 같은 색을 쓴다 (고정색)
export const OUTLINE_COLOR = '#201F32'

export const DEFAULT_COLORS = {
  skinColor: '#FFD6B0',
  hairColor: '#794B36',
  outfitColor: '#FFFFFF',
}

// 온보딩에서 보여줄 피부색 프리셋 (밝은 톤 → 어두운 톤)
export const SKIN_PRESETS = ['#FFE4CC', '#FFD6B0', '#E8B894', '#C68642', '#8D5524', '#5C3A21']

export function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const n = parseInt(full, 16)
  if (!Number.isFinite(n) || full.length !== 6) return null
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function shadeRgb([r, g, b], amount) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)))
  const [dr, dg, db] = Array.isArray(amount) ? amount : [amount, amount, amount]
  return [clamp(r + dr), clamp(g + dg), clamp(b + db)]
}

// 사용자 색 → 기준색 치환표. 반환: { 'r,g,b'(기준색): [r,g,b](실제 색) }
export function buildSwapTable(colors = {}) {
  const table = new Map()
  for (const def of Object.values(KEY_COLORS)) {
    const source = hexToRgb(colors[def.from] ?? DEFAULT_COLORS[def.from]) || hexToRgb(DEFAULT_COLORS[def.from])
    table.set(hexToRgb(def.color).join(','), shadeRgb(source, def.shade))
  }
  return table
}
