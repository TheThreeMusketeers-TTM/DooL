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
  pet: { kind: 'HAM', name: '햄찌', level: 7, exp: 0.64, snacks: 3 }, // exp: 다음 레벨까지 채운 비율(0~1)
  room: {
    background: 'ROOM_WHITE_PLAIN',
    // 기본 방은 가구 없이 시작한다. 배치 예: { item: 'FRAME_PHOTO', x: 62, y: 70, flipped: false, z: 0 }
    // 위치는 방 그림(128×184) 좌표의 왼쪽 위. flipped면 좌우를 뒤집고, z가 클수록 위에 그린다.
    furniture: [],
  },
  coins: 1240,
  unreadNotifications: 2,
  newLetters: 1,
  mission: { title: '서로에게 칭찬 한마디 남기기', done: 0, total: 2, actionLabel: '남기기' },
}
