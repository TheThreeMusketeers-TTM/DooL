// 가구 색 바꾸기. 가구마다 칠할 수 있는 부분(나무, 화분, 러그 천 등)의 명암 색 묶음을 정해 두고,
// 그 부분만 사용자 색으로 바꾼다 (compose.js의 addShadeSwap). 여기 없는 가구는 색을 바꿀 수 없다.
// 가구 그림을 새로 그리거나 바꾸면 이 표도 같이 고친다.

import { addShadeSwap, swapPixels } from './compose.js'

const WOOD = ['#A07A55', '#7D5C3E']

// { part: 칠하는 부분 이름, base: 기준색(= 기본 색), shades: 그 부분에 쓴 색들 }
export const FURNITURE_PAINT = {
  RUG_ROUND: { part: '러그', base: '#F4F6F8', shades: ['#F4F6F8', '#E9EDF0', '#E2E6EA'] },
  PLANT_SMALL: { part: '화분', base: '#E8916B', shades: ['#F0A27E', '#E8916B', '#C96F4B', '#9A4F33'] },
  FLOOR_LAMP: { part: '갓', base: '#FFF3CF', shades: ['#FFF3CF', '#F2D690'] },
  FRAME_HEART: { part: '액자 틀', base: '#A07A55', shades: WOOD },
  FRAME_PHOTO: { part: '액자 틀', base: '#A07A55', shades: WOOD },
  SHELF_BOOKS: { part: '선반', base: '#A07A55', shades: WOOD },
  BED: { part: '이불', base: '#9DB8D9', shades: ['#B9D0EA', '#9DB8D9', '#7E9CC2'] },
  SOFA: { part: '소파 천', base: '#E9737F', shades: ['#F7B2B9', '#E9737F', '#C9435C'] },
  DESK: { part: '책상', base: '#A07A55', shades: ['#BE9670', ...WOOD] },
  PLANT_TALL: { part: '화분', base: '#E8916B', shades: ['#E8916B', '#C9704E'] },
  CLOCK: { part: '시계 틀', base: '#7D5C3E', shades: ['#7D5C3E'] },
  CUSHION: { part: '방석', base: '#FFD166', shades: ['#FFE39E', '#FFD166', '#E0A94A'] },
}

// 가구 색으로 고를 수 있는 색
export const FURNITURE_COLORS = ['#F4F6F8', '#F6C3D0', '#FFE08A', '#BFE3C0', '#B9D8F2', '#CFC8EE', '#A07A55', '#6B6B7B']

/** 색을 바꿀 수 있는 가구인지 */
export const isPaintable = (item) => !!FURNITURE_PAINT[item]

/** 가구의 지금 색 (따로 칠하지 않았으면 기본 색). 색을 못 바꾸는 가구는 null */
export function furnitureColor(item, color) {
  const paint = FURNITURE_PAINT[item]
  if (!paint) return null
  return color ?? paint.base
}

/** 가구 그림 픽셀을 color로 칠한 새 픽셀. 기본 색이거나 못 바꾸는 가구면 그대로 */
export function paintFurniture(art, item, color) {
  const paint = FURNITURE_PAINT[item]
  if (!paint || !color || color.toUpperCase() === paint.base) return art
  return swapPixels(art, addShadeSwap(new Map(), paint.shades, paint.base, color))
}
