// 아이템 키 → 스프라이트 PNG 목록
// Metro 번들러는 require()에 고정된 경로만 받으므로, 스프라이트를 추가하면 여기에도 한 줄 추가한다.

export const CHARACTER_SPRITES = {
  body: {
    FEMALE: require('../assets/sprites/body/FEMALE.png'),
    MALE: require('../assets/sprites/body/MALE.png'),
  },
  bottom: {
    SHORTS: require('../assets/sprites/bottom/SHORTS.png'),
  },
  outfit: {
    TEE_FEMALE: require('../assets/sprites/outfit/TEE_FEMALE.png'),
    TEE_MALE: require('../assets/sprites/outfit/TEE_MALE.png'),
  },
  hair: {
    BOB: require('../assets/sprites/hair/BOB.png'),
    SHORT: require('../assets/sprites/hair/SHORT.png'),
  },
  accessory: {},
}

export const PET_SPRITES = {
  PENG: require('../assets/sprites/pet/PENG.png'),
  HAM: require('../assets/sprites/pet/HAM.png'),
  OTTER: require('../assets/sprites/pet/OTTER.png'),
  REDPANDA: require('../assets/sprites/pet/REDPANDA.png'),
  HEDGEHOG: require('../assets/sprites/pet/HEDGEHOG.png'),
  CAPY: require('../assets/sprites/pet/CAPY.png'),
}

// 가구 (방 그림 좌표 기준으로 배치한다)
export const FURNITURE_SPRITES = {
  GARLAND: require('../assets/sprites/furniture/GARLAND.png'),
  FRAME_PHOTO: require('../assets/sprites/furniture/FRAME_PHOTO.png'),
  FRAME_HEART: require('../assets/sprites/furniture/FRAME_HEART.png'),
  SHELF_BOOKS: require('../assets/sprites/furniture/SHELF_BOOKS.png'),
  FLOOR_LAMP: require('../assets/sprites/furniture/FLOOR_LAMP.png'),
}

// 방 배경 (128×184)
export const ROOM_SPRITES = {
  ROOM_WHITE_PLAIN: require('../assets/rooms/ROOM_WHITE_PLAIN.png'),
}
