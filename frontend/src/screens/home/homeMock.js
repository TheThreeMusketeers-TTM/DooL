// 홈 정보 API(DL-10)가 생기기 전까지 쓰는 고정 데이터
export const HOME_MOCK = {
  startedOn: '2025-11-01', // 사귄 날. 디데이는 이 날짜로 계산한다
  ddayTitle: null, // 디데이 이름 (자유 형식). 비어 있으면 '내 이름 ♥ 상대 이름'
  me: {
    name: '민지',
    character: {
      parts: { body: 'FEMALE', hair: 'BOB', outfit: 'TEE_FEMALE' },
      colors: { hairColor: '#794B36', outfitColor: '#FFFFFF' },
    },
  },
  partner: {
    name: '준호',
    character: {
      parts: { body: 'MALE', hair: 'SHORT', outfit: 'TEE_MALE', bottom: 'SHORTS' },
      colors: { hairColor: '#6E4533', outfitColor: '#FFFFFF' },
    },
  },
  // level: 1(알)~5(성체), exp: 지금 레벨에서 쌓인 경험치, strokesLeft: 오늘 남은 쓰다듬기 횟수
  // snacks는 커플이 가진 간식 수 (서버에서는 couples에 있다)
  // accessory: 펫 소품 (꾸미기에서 고른다, 없으면 null)
  pet: { kind: 'HAM', name: '햄찌', level: 2, exp: 670, strokesLeft: 3, snacks: 3, snackFeedsLeft: 5, accessory: null, companions: [] },
  room: {
    background: 'ROOM_WHITE_PLAIN',
    // 벽지·바닥 (꾸미기에서 고른다). 그림이 생기면(DL-28) 방 그림을 벽·바닥으로 나눠 그린다
    wall: 'WALL_BASIC',
    floor: 'FLOOR_BASIC',
    // 벽·바닥 색 (방 그림의 벽·바닥 색이 이 색으로 바뀐다). 기본은 roomLayout.js의 DEFAULT_WALL_COLOR · DEFAULT_FLOOR_COLOR
    wallColor: '#FCFCFC',
    floorColor: '#E3C7A2',
    // 기본 방은 가구 없이 시작한다. 배치 예: { item: 'FRAME_PHOTO', x: 62, y: 70, flipped: false, z: 0 }
    // 위치는 방 그림(128×184) 좌표의 왼쪽 위. flipped면 좌우를 뒤집고, z가 클수록 위에 그린다.
    // 기본 방에는 동그란 러그가 깔려 있다 (예전에는 방 그림에 그려져 있던 러그. 꾸미기에서 뺄 수 있다)
    furniture: [{ item: 'RUG_ROUND', x: 16, y: 151, flipped: false, z: 0 }],
  },
  coins: 1240,
  unreadNotifications: 2,
  newLetters: 1,
  mission: { title: '서로에게 칭찬 한마디 남기기', done: 0, total: 2, actionLabel: '남기기' },
}
