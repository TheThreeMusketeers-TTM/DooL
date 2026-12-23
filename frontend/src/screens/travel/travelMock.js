/**
 * 여행(데이트 지도) 전용 디자인 토큰 및 목(Mock) 여행 기록 데이터 (DL-61).
 *
 * - 백엔드 API(DL-66, DL-67) 연결(DL-68) 전까지 프론트 화면 검증에 사용한다.
 * - content 필드는 짧은 한 줄 코멘트와 긴 여행 일기(줄바꿈 포함, DB TEXT)를 모두 담을 수 있다.
 */

export const TRAVEL_COLORS = {
  bg: '#F8F7F4',
  card: '#FFFFFF',
  border: '#E5E3DD',
  seaBg: '#F1F5FA',
  seaGrid: '#E4ECF5',
  primary: '#7C69C4',
  primaryDark: '#5B49A3',
  primarySoft: '#F1EEF9',
  primaryBorder: '#CFC6EE',
  unvisitedFill: '#ECEAE3',
  unvisitedStroke: '#CFCBC0',
  visitedFill: '#C5B8EE',
  visitedFillStrong: '#9E8CD8',
  visitedStroke: '#FFFFFF',
  selectedStroke: '#5B49A3',
  accentPink: '#E98AA6',
  textMuted: '#8B8780',
}

export function createInitialTravelLogs() {
  return [
    {
      id: 'travel-1',
      region: 'SEOUL',
      visitDate: '2026-12-14',
      creatorId: 'me',
      creatorNickname: '민지',
      content: '성수동 팝업스토어 돌고 서울숲 노을 보면서 산책한 날!\n겨울 바람은 차가웠지만 따뜻한 라떼 나눠 마셔서 하나도 안 추웠다.',
      photos: [
        { id: 'photo-1', photoUrl: 'https://picsum.photos/seed/dool-seoul-1/600/600', sortOrder: 0 },
        { id: 'photo-2', photoUrl: 'https://picsum.photos/seed/dool-seoul-2/600/600', sortOrder: 1 },
      ],
    },
    {
      id: 'travel-2',
      region: 'SEOUL',
      visitDate: '2026-11-02',
      creatorId: 'partner',
      creatorNickname: '준호',
      content: '남산 타워 야경 데이트, 자물쇠 걸고 돈까스 먹기 완료!',
      photos: [
        { id: 'photo-3', photoUrl: 'https://picsum.photos/seed/dool-seoul-3/600/600', sortOrder: 0 },
      ],
    },
    {
      id: 'travel-3',
      region: 'GANGWON',
      visitDate: '2026-10-18',
      creatorId: 'me',
      creatorNickname: '민지',
      content: '강릉 안목해변 커피거리에서 파도 소리 들으며 멍 때리기.\n초당순두부 젤라또가 생각보다 너무 고소해서 두 번 사 먹었다!',
      photos: [
        { id: 'photo-4', photoUrl: 'https://picsum.photos/seed/dool-gangwon-1/600/600', sortOrder: 0 },
      ],
    },
    {
      id: 'travel-4',
      region: 'BUSAN',
      visitDate: '2026-09-21',
      creatorId: 'partner',
      creatorNickname: '준호',
      content: '광안리 드론쇼 보고 해운대 야시장까지 풀코스 2박 3일 부산 여행!\n밤바다 반짝이는 게 아직도 생생하다.',
      photos: [
        { id: 'photo-5', photoUrl: 'https://picsum.photos/seed/dool-busan-1/600/600', sortOrder: 0 },
        { id: 'photo-6', photoUrl: 'https://picsum.photos/seed/dool-busan-2/600/600', sortOrder: 1 },
      ],
    },
    {
      id: 'travel-5',
      region: 'JEJU',
      visitDate: '2026-08-09',
      creatorId: 'me',
      creatorNickname: '민지',
      content: '협재 해수욕장 에메랄드빛 바다랑 오름 일몰.\n렌터카 창문 열고 드라이브할 때 틀었던 노래들이 아직도 최애 플레이리스트!',
      photos: [
        { id: 'photo-7', photoUrl: 'https://picsum.photos/seed/dool-jeju-1/600/600', sortOrder: 0 },
      ],
    },
    {
      id: 'travel-6',
      region: 'JEONNAM',
      visitDate: '2026-07-12',
      creatorId: 'partner',
      creatorNickname: '준호',
      content: '여수 밤바다 케이블카 타고 돌산대교 야경 구경하기 ✨',
      photos: [
        { id: 'photo-8', photoUrl: 'https://picsum.photos/seed/dool-jeonnam-1/600/600', sortOrder: 0 },
      ],
    },
  ]
}
