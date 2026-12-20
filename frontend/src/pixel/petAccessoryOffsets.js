// 펫 소품을 펫마다·단계마다 조금씩 옮기는 칸 수. 기준 자리(petStages.js의 ANCHORS)에서 더하는 값이다
// 도트 공방의 펫 소품 탭에서 화살표로 옮기고 "자리 저장"을 누르면 이 파일이 다시 쓰인다. 여기 없는 소품·펫·단계는 0
export const ACCESSORY_OFFSETS = {
  BEANIE: {
    HAM: { 2: { x: 0, y: 1 }, 3: { x: 0, y: 2 }, 4: { x: 0, y: 1 }, 5: { x: 0, y: 1 } },
    PENG: { 2: { x: 0, y: 2 }, 3: { x: 0, y: 3 }, 4: { x: 0, y: 3 }, 5: { x: 0, y: 3 } },
    OTTER: { 2: { x: 0, y: 1 }, 3: { x: 0, y: 2 }, 4: { x: 0, y: 1 }, 5: { x: 0, y: 1 } },
    REDPANDA: { 2: { x: 0, y: 1 }, 3: { x: 0, y: 1 }, 4: { x: 0, y: 1 }, 5: { x: 0, y: 1 } },
    HEDGEHOG: { 2: { x: 0, y: 2 }, 3: { x: 0, y: 2 }, 4: { x: 0, y: 3 }, 5: { x: 0, y: 2 } },
    CAPY: { 2: { x: 0, y: 1 }, 3: { x: 0, y: 2 }, 4: { x: 0, y: 2 }, 5: { x: 0, y: 3 } },
  },
  RIBBON: {
    HAM: { 2: { x: 2, y: 0 }, 3: { x: 1, y: 1 }, 4: { x: 2, y: 0 }, 5: { x: 4, y: 2 } },
    PENG: { 2: { x: 1, y: 1 }, 3: { x: 0, y: 2 }, 4: { x: 1, y: 1 }, 5: { x: 1, y: 4 } },
    OTTER: { 2: { x: 1, y: 0 }, 3: { x: 1, y: 1 }, 4: { x: 1, y: 0 }, 5: { x: 3, y: 2 } },
    REDPANDA: { 2: { x: 1, y: 0 }, 3: { x: 0, y: 0 }, 4: { x: 1, y: 0 }, 5: { x: 4, y: 2 } },
    HEDGEHOG: { 2: { x: 1, y: 1 }, 3: { x: 1, y: 2 }, 4: { x: 1, y: 2 }, 5: { x: 3, y: 3 } },
    CAPY: { 2: { x: 1, y: 0 }, 3: { x: 1, y: 1 }, 4: { x: 2, y: 1 }, 5: { x: 4, y: 4 } },
  },
}

/** 소품을 기준 자리에서 더 옮길 칸 수 { x, y } */
export function accessoryOffset(key, kind, level) {
  const o = ACCESSORY_OFFSETS[key]?.[kind]?.[level]
  return { x: o?.x ?? 0, y: o?.y ?? 0 }
}
