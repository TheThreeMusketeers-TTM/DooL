import { PET_EGG_SPRITE, PET_SPRITES, PET_STAGE_SPRITES } from './sprites.js'

// 펫 성장 단계별 그림과, 꾸미기 아이템을 씌울 자리.
// 단계 그림은 모두 20×20이고 발(맨 아래 줄)과 몸 가운데 줄(x 8.5)을 맞춰 그렸다 (방 안에서 서 있는 자리가 바뀌지 않게).

/**
 * 레벨에 맞는 펫 그림. 레벨 1은 모든 펫이 같은 알이다. 단계 그림이 없는 펫은 기본(성체) 그림을 돌려준다.
 * @returns {number|undefined} require()한 PNG
 */
export function petSprite(kind, level) {
  if (level <= 1) return PET_EGG_SPRITE
  return PET_STAGE_SPRITES[kind]?.[level] ?? PET_SPRITES[kind]
}

/**
 * 꾸미기 아이템을 씌울 자리 (펫 그림 20×20 안의 도트 좌표). Epic 4 펫 꾸미기에서 쓴다.
 * head: 머리 꼭대기 가운데 (모자), neck: 목 가운데 (리본·목도리). x는 몸 가운데 줄이라 .5가 붙는다.
 * 알(레벨 1)은 꾸미지 않으므로 자리가 없다. 그림을 고치면 이 값도 같이 맞춘다.
 */
const ANCHORS = {
  HAM: {
    2: { head: { x: 8.5, y: 8 }, neck: { x: 8.5, y: 13 } },
    3: { head: { x: 8.5, y: 9 }, neck: { x: 8.5, y: 15 } },
    4: { head: { x: 8.5, y: 7 }, neck: { x: 8.5, y: 14 } },
    5: { head: { x: 8.5, y: 4 }, neck: { x: 8.5, y: 15 } },
  },
  PENG: {
    2: { head: { x: 8.5, y: 8 }, neck: { x: 8.5, y: 13 } },
    3: { head: { x: 8.5, y: 9 }, neck: { x: 8.5, y: 15 } },
    4: { head: { x: 8.5, y: 7 }, neck: { x: 8.5, y: 14 } },
    5: { head: { x: 8.5, y: 2 }, neck: { x: 8.5, y: 15 } },
  },
  OTTER: {
    2: { head: { x: 8.5, y: 8 }, neck: { x: 8.5, y: 13 } },
    3: { head: { x: 8.5, y: 10 }, neck: { x: 8.5, y: 15 } },
    4: { head: { x: 8.5, y: 7 }, neck: { x: 8.5, y: 14 } },
    5: { head: { x: 8.5, y: 4 }, neck: { x: 8.5, y: 15 } },
  },
  REDPANDA: {
    2: { head: { x: 8.5, y: 8 }, neck: { x: 8.5, y: 13 } },
    3: { head: { x: 8.5, y: 10 }, neck: { x: 8.5, y: 15 } },
    4: { head: { x: 8.5, y: 7 }, neck: { x: 8.5, y: 14 } },
    5: { head: { x: 8.5, y: 4 }, neck: { x: 8.5, y: 15 } },
  },
  HEDGEHOG: {
    2: { head: { x: 8.5, y: 8 }, neck: { x: 8.5, y: 13 } },
    3: { head: { x: 8.5, y: 10 }, neck: { x: 8.5, y: 15 } },
    4: { head: { x: 8.5, y: 6 }, neck: { x: 8.5, y: 14 } },
    5: { head: { x: 8.5, y: 3 }, neck: { x: 8.5, y: 15 } },
  },
  CAPY: {
    2: { head: { x: 8.5, y: 8 }, neck: { x: 8.5, y: 13 } },
    3: { head: { x: 8.5, y: 10 }, neck: { x: 8.5, y: 15 } },
    4: { head: { x: 8.5, y: 7 }, neck: { x: 8.5, y: 14 } },
    5: { head: { x: 8.5, y: 3 }, neck: { x: 8.5, y: 15 } },
  },
}

/** @returns {{ head: {x,y}, neck: {x,y} } | null} */
export function petAnchors(kind, level) {
  return ANCHORS[kind]?.[level] ?? null
}
