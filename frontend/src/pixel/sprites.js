// 아이템 키 → 스프라이트 PNG 목록
// Metro 번들러는 require()에 고정된 경로만 받으므로, 스프라이트를 추가하면 여기에도 한 줄 추가한다.

export const CHARACTER_SPRITES = {
  body: {
    FEMALE: require('../assets/sprites/body/FEMALE.png'),
    MALE: require('../assets/sprites/body/MALE.png'),
  },
  bottom: {
    SHORTS: require('../assets/sprites/bottom/SHORTS.png'),
    PANTS: require('../assets/sprites/bottom/PANTS.png'),
    SKIRT: require('../assets/sprites/bottom/SKIRT.png'),
  },
  outfit: {
    TEE_FEMALE: require('../assets/sprites/outfit/TEE_FEMALE.png'),
    TEE_MALE: require('../assets/sprites/outfit/TEE_MALE.png'),
    DRESS_SKY: require('../assets/sprites/outfit/DRESS_SKY.png'),
    HOODIE_FEMALE: require('../assets/sprites/outfit/HOODIE_FEMALE.png'),
    HOODIE_MALE: require('../assets/sprites/outfit/HOODIE_MALE.png'),
    SHIRT_FEMALE: require('../assets/sprites/outfit/SHIRT_FEMALE.png'),
    SHIRT_MALE: require('../assets/sprites/outfit/SHIRT_MALE.png'),
    KNIT_FEMALE: require('../assets/sprites/outfit/KNIT_FEMALE.png'),
    KNIT_MALE: require('../assets/sprites/outfit/KNIT_MALE.png'),
  },
  hair: {
    BOB: require('../assets/sprites/hair/BOB.png'),
    SHORT: require('../assets/sprites/hair/SHORT.png'),
    LONG: require('../assets/sprites/hair/LONG.png'),
    BUN: require('../assets/sprites/hair/BUN.png'),
    CURLY: require('../assets/sprites/hair/CURLY.png'),
  },
  shoes: {
    SNEAKERS: require('../assets/sprites/shoes/SNEAKERS.png'),
    LOAFERS: require('../assets/sprites/shoes/LOAFERS.png'),
    BOOTS: require('../assets/sprites/shoes/BOOTS.png'),
  },
  accessory: {
    HAIRPIN_HEART: require('../assets/sprites/accessory/HAIRPIN_HEART.png'),
    GLASSES: require('../assets/sprites/accessory/GLASSES.png'),
    RIBBON_BOW: require('../assets/sprites/accessory/RIBBON_BOW.png'),
  },
}

/** 그림이 있는 캐릭터 아이템인지 (그림이 아직 없는 아이템은 그리지 않고 넘어가려고) */
export const hasCharacterSprite = (layer, item) => !!CHARACTER_SPRITES[layer]?.[item]

/** 그림이 있는 아이템만 남긴 착용 정보. 그림이 아직 없는 아이템(상점의 '그림 준비 중')을 입어도 경고 없이 넘어간다 */
export function drawableParts(parts = {}) {
  return Object.fromEntries(Object.entries(parts).filter(([layer, item]) => item && hasCharacterSprite(layer, item)))
}

export const PET_SPRITES = {
  PENG: require('../assets/sprites/pet/PENG.png'),
  HAM: require('../assets/sprites/pet/HAM.png'),
  OTTER: require('../assets/sprites/pet/OTTER.png'),
  REDPANDA: require('../assets/sprites/pet/REDPANDA.png'),
  HEDGEHOG: require('../assets/sprites/pet/HEDGEHOG.png'),
  CAPY: require('../assets/sprites/pet/CAPY.png'),
}

// 펫 성장 단계별 그림. 레벨 1(알)은 모든 펫이 같은 알 그림이고 (어떤 펫이 나올지 깨기 전엔 모른다),
// 2(아기)~5(성체)는 종류마다 다르다. 5는 PET_SPRITES와 같은 그림이다. 고르는 건 pixel/petStages.js
export const PET_EGG_SPRITE = require('../assets/sprites/pet/EGG.png')

export const PET_STAGE_SPRITES = {
  HAM: {
    2: require('../assets/sprites/pet/HAM_2.png'),
    3: require('../assets/sprites/pet/HAM_3.png'),
    4: require('../assets/sprites/pet/HAM_4.png'),
    5: require('../assets/sprites/pet/HAM.png'),
  },
  PENG: {
    2: require('../assets/sprites/pet/PENG_2.png'),
    3: require('../assets/sprites/pet/PENG_3.png'),
    4: require('../assets/sprites/pet/PENG_4.png'),
    5: require('../assets/sprites/pet/PENG.png'),
  },
  OTTER: {
    2: require('../assets/sprites/pet/OTTER_2.png'),
    3: require('../assets/sprites/pet/OTTER_3.png'),
    4: require('../assets/sprites/pet/OTTER_4.png'),
    5: require('../assets/sprites/pet/OTTER.png'),
  },
  REDPANDA: {
    2: require('../assets/sprites/pet/REDPANDA_2.png'),
    3: require('../assets/sprites/pet/REDPANDA_3.png'),
    4: require('../assets/sprites/pet/REDPANDA_4.png'),
    5: require('../assets/sprites/pet/REDPANDA.png'),
  },
  HEDGEHOG: {
    2: require('../assets/sprites/pet/HEDGEHOG_2.png'),
    3: require('../assets/sprites/pet/HEDGEHOG_3.png'),
    4: require('../assets/sprites/pet/HEDGEHOG_4.png'),
    5: require('../assets/sprites/pet/HEDGEHOG.png'),
  },
  CAPY: {
    2: require('../assets/sprites/pet/CAPY_2.png'),
    3: require('../assets/sprites/pet/CAPY_3.png'),
    4: require('../assets/sprites/pet/CAPY_4.png'),
    5: require('../assets/sprites/pet/CAPY.png'),
  },
}

// 펫 소품. anchor: 'head'(모자처럼 머리 위) | 'neck'(리본·목도리처럼 목). 놓는 자리는 pixel/petStages.js의 accessoryOrigin
// 그림은 소품 크기만큼만 그리고, 펫이 자라는 만큼 단계마다 따로 그린다 (파일 이름은 펫처럼 5단계는 이름만, 2~4단계는 _2 · _3 · _4)
// anchor: 씌우는 자리 (head 머리 위 / neck 목). 단계별 자리는 petStages.js의 ANCHORS
// 소품마다·펫마다·단계마다 조금씩 옮기는 값은 petAccessoryOffsets.js
export const PET_ACCESSORY_SPRITES = {
  RIBBON: {
    anchor: 'head',
    stages: { 2: require('../assets/sprites/pet_accessory/RIBBON_2.png'), 3: require('../assets/sprites/pet_accessory/RIBBON_3.png'), 4: require('../assets/sprites/pet_accessory/RIBBON_4.png'), 5: require('../assets/sprites/pet_accessory/RIBBON.png') },
  },
  BEANIE: {
    anchor: 'head',
    stages: { 2: require('../assets/sprites/pet_accessory/BEANIE_2.png'), 3: require('../assets/sprites/pet_accessory/BEANIE_3.png'), 4: require('../assets/sprites/pet_accessory/BEANIE_4.png'), 5: require('../assets/sprites/pet_accessory/BEANIE.png') },
  },
  SCARF: {
    anchor: 'neck',
    stages: { 2: require('../assets/sprites/pet_accessory/SCARF_2.png'), 3: require('../assets/sprites/pet_accessory/SCARF_3.png'), 4: require('../assets/sprites/pet_accessory/SCARF_4.png'), 5: require('../assets/sprites/pet_accessory/SCARF.png') },
  },
}

/** 펫 단계에 맞는 소품 그림. 그 단계 그림이 없으면 5단계 그림 */
export function petAccessorySource(key, level = 5) {
  const def = PET_ACCESSORY_SPRITES[key]
  if (!def) return null
  return def.stages[level] ?? def.stages[5] ?? null
}

// 가구 (방 그림 좌표 기준으로 배치한다)
export const FURNITURE_SPRITES = {
  GARLAND: require('../assets/sprites/furniture/GARLAND.png'),
  FRAME_PHOTO: require('../assets/sprites/furniture/FRAME_PHOTO.png'),
  FRAME_HEART: require('../assets/sprites/furniture/FRAME_HEART.png'),
  SHELF_BOOKS: require('../assets/sprites/furniture/SHELF_BOOKS.png'),
  FLOOR_LAMP: require('../assets/sprites/furniture/FLOOR_LAMP.png'),
  PLANT_SMALL: require('../assets/sprites/furniture/PLANT_SMALL.png'),
  RUG_ROUND: require('../assets/sprites/furniture/RUG_ROUND.png'),
  BED: require('../assets/sprites/furniture/BED.png'),
  SOFA: require('../assets/sprites/furniture/SOFA.png'),
  DESK: require('../assets/sprites/furniture/DESK.png'),
  PLANT_TALL: require('../assets/sprites/furniture/PLANT_TALL.png'),
  CLOCK: require('../assets/sprites/furniture/CLOCK.png'),
  CUSHION: require('../assets/sprites/furniture/CUSHION.png'),
}

// 가구 그림 크기 [가로, 세로] (방에 처음 놓을 자리를 그림을 읽기 전에 정하려고). 그림을 바꾸면 같이 고친다
export const FURNITURE_SIZE = {
  GARLAND: [117, 9],
  FRAME_PHOTO: [18, 15],
  FRAME_HEART: [12, 12],
  SHELF_BOOKS: [32, 16],
  FLOOR_LAMP: [11, 28],
  PLANT_SMALL: [12, 17],
  RUG_ROUND: [97, 27],
  BED: [40, 26],
  SOFA: [36, 20],
  DESK: [30, 22],
  PLANT_TALL: [14, 28],
  CLOCK: [12, 12],
  CUSHION: [16, 8],
}

// 바닥에 까는 가구. 캐릭터보다 아래로 내려와도 언제나 캐릭터 뒤에 그린다 (screens/home/roomLayout.js의 splitFurniture)
export const FLAT_FURNITURE = new Set(['RUG_ROUND'])

// 편지지 (96×128, 머리·줄칸·꼬리 규칙은 pixel/letterPaper.js). ink: 그 편지지에 어울리는 글씨 색
export const LETTER_SPRITES = {
  BASIC: { source: require('../assets/sprites/letter/BASIC.png'), ink: '#4A4A55' },
  HEART: { source: require('../assets/sprites/letter/HEART.png'), ink: '#A0485E' },
  SNOW: { source: require('../assets/sprites/letter/SNOW.png'), ink: '#3E5F86' },
}

// 벽지·바닥 무늬 타일 (방 그림의 윗벽·바닥에 반복해서 깐다. 규칙은 screens/home/roomLayout.js의 decorateRoom)
// 벽지: 가로 32칸 이하 · 세로 20의 약수, 바닥: 가로 32칸 이하 · 세로 12의 약수. 기본 벽지·바닥(WALL_BASIC · FLOOR_BASIC)은 방 그림 그대로라 없다
export const WALL_SPRITES = {
  WALL_FLOWER_STRIPE: require('../assets/sprites/wall/WALL_FLOWER_STRIPE.png'),
}
export const FLOOR_SPRITES = {
  FLOOR_LONG_PLANK: require('../assets/sprites/floor/FLOOR_LONG_PLANK.png'),
}

// 방 배경 (128×184)
export const ROOM_SPRITES = {
  ROOM_WHITE_PLAIN: require('../assets/rooms/ROOM_WHITE_PLAIN.png'),
  STUDY_ROOM_WHITE: require('../assets/rooms/STUDY_ROOM_WHITE.png'),
}
