/**
 * 여행(데이트 지도) 전용 디자인 토큰 및 목(Mock) 여행 기록 데이터 (DL-61, DL-62).
 *
 * - 백엔드 API(DL-66, DL-67) 연결(DL-68) 전까지 프론트 화면 검증에 사용한다.
 * - 5단계 보라 잔디 그라데이션(0 / 1~2 / 3~5 / 6~9 / 10+)과 포토 뷰 대표 사진 클리핑을
 *   한눈에 확인할 수 있도록 지역별 방문 횟수를 골고루 구성했다.
 *   (서울 10회 · 부산 6회 · 강원 3회 · 전남 2회 · 제주 1회)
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
  photoScrim: 'rgba(28, 22, 52, 0.24)',
  photoLabelStroke: 'rgba(32, 22, 64, 0.82)',
  accentPink: '#E98AA6',
  textMuted: '#8B8780',
}

export const MAP_VIEW_MODES = [
  { key: 'photo', label: '포토 뷰' },
  { key: 'grass', label: '잔디 뷰' },
]

function repeatLogs(prefix, region, count, baseDates, creatorAlternator, photoSeedPrefix, contents) {
  return Array.from({ length: count }, (_, idx) => {
    const isMe = creatorAlternator ? idx % 2 === 0 : true
    return {
      id: `${prefix}-${idx + 1}`,
      region,
      visitDate: baseDates[idx],
      creatorId: isMe ? 'me' : 'partner',
      creatorNickname: isMe ? '민지' : '준호',
      content: contents[idx % contents.length],
      photos: [
        {
          id: `${prefix}-photo-${idx + 1}-1`,
          photoUrl: `https://picsum.photos/seed/${photoSeedPrefix}-${idx + 1}/600/600`,
          sortOrder: 0,
        },
        ...(idx === 0
          ? [
              {
                id: `${prefix}-photo-${idx + 1}-2`,
                photoUrl: `https://picsum.photos/seed/${photoSeedPrefix}-extra/600/600`,
                sortOrder: 1,
              },
            ]
          : []),
      ],
    }
  })
}

export function createInitialTravelLogs() {
  return [
    // 서울 10회 (잔디 Lv.4: 10회 이상 딥 퍼플)
    ...repeatLogs(
      'seoul',
      'SEOUL',
      10,
      [
        '2026-12-14',
        '2026-11-28',
        '2026-11-02',
        '2026-10-11',
        '2026-09-19',
        '2026-08-22',
        '2026-07-15',
        '2026-06-06',
        '2026-05-03',
        '2026-04-12',
      ],
      true,
      'dool-seoul-view',
      [
        '성수동 팝업스토어 돌고 서울숲 노을 보면서 산책한 날!\n겨울 바람은 차가웠지만 따뜻한 라떼 나눠 마셔서 하나도 안 추웠다.',
        '남산 타워 야경 데이트, 자물쇠 걸고 돈까스 먹기 완료!',
        '한강 반포지구 돗자리 펴고 치킨이랑 라면 먹으면서 노을 구경.',
        '북촌 한옥마을 골목 산책 후 소금빵 맛집 정복!',
      ],
    ),
    // 부산 6회 (잔디 Lv.3: 6~9회 진보라, 첫 번째 기록은 2박 3일 연박 예시)
    ...repeatLogs(
      'busan',
      'BUSAN',
      6,
      ['2026-11-15', '2026-09-21', '2026-07-26', '2026-05-18', '2026-03-09', '2026-01-24'],
      true,
      'dool-busan-sea',
      [
        '광안리 드론쇼 보고 해운대 야시장까지 풀코스 2박 3일 부산 여행!\n밤바다 반짝이는 게 아직도 생생하다.',
        '흰여울문화마을 바닷길 걸으며 찍은 인생샷 대방출.',
        '송정 바다 서핑 도전하고 국밥으로 마무리한 완벽한 주말!',
      ],
    ).map((log, idx) => (idx === 0 ? { ...log, visitEndDate: '2026-11-17' } : log)),
    // 강원 3회 (잔디 Lv.2: 3~5회 연보라)
    ...repeatLogs(
      'gangwon',
      'GANGWON',
      3,
      ['2026-10-18', '2026-08-03', '2026-04-20'],
      true,
      'dool-gangwon-beach',
      [
        '강릉 안목해변 커피거리에서 파도 소리 들으며 멍 때리기.\n초당순두부 젤라또가 생각보다 너무 고소해서 두 번 사 먹었다!',
        '속초 중앙시장 닭강정 사서 영금정 바다 보며 먹방.',
        '춘천 소양강 스카이워크 걷고 숯불 닭갈비 클리어!',
      ],
    ),
    // 전남 2회 (잔디 Lv.1: 1~2회 연한 라벤더)
    ...repeatLogs(
      'jeonnam',
      'JEONNAM',
      2,
      ['2026-07-12', '2026-05-10'],
      true,
      'dool-jeonnam-night',
      [
        '여수 밤바다 케이블카 타고 돌산대교 야경 구경하기 ✨',
        '순천만 습지 갈대밭 걸으면서 찍은 커플 사진이 제일 마음에 든다.',
      ],
    ),
    // 제주 1회 (잔디 Lv.1: 1~2회 연한 라벤더)
    ...repeatLogs(
      'jeju',
      'JEJU',
      1,
      ['2026-08-09'],
      false,
      'dool-jeju-island',
      [
        '협재 해수욕장 에메랄드빛 바다랑 오름 일몰.\n렌터카 창문 열고 드라이브할 때 틀었던 노래들이 아직도 최애 플레이리스트!',
      ],
    ),
  ]
}

const MOCK_DELAY_MS = 250
let localLogSeq = 1
let localPhotoSeq = 1

/**
 * 새 여행 기록 등록 (목 구현, DL-64).
 * 추후 DL-68(API 연결)에서 이 함수 내부만 POST /api/travel/logs 요청으로 교체한다.
 */
export async function createTravelLog({
  region,
  visitDate,
  visitEndDate = null,
  content,
  photos = [],
  creatorId = 'me',
  creatorNickname = '민지',
}) {
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
  const trimmedContent = String(content ?? '').trim()
  const normalizedEnd = visitEndDate && visitEndDate > visitDate ? visitEndDate : null
  const normalizedPhotos = (Array.isArray(photos) ? photos : []).map((photo, idx) => ({
    id: photo.id || `travel-photo-local-${Date.now()}-${localPhotoSeq++}`,
    photoUrl: photo.photoUrl,
    sortOrder: idx,
  }))

  return {
    id: `travel-local-${Date.now()}-${localLogSeq++}`,
    region,
    visitDate,
    ...(normalizedEnd ? { visitEndDate: normalizedEnd } : {}),
    creatorId,
    creatorNickname,
    content: trimmedContent || null,
    photos: normalizedPhotos,
  }
}

/**
 * 등록된 여행 기록 수정 (목 구현, DL-64).
 * 추후 DL-68(API 연결)에서 이 함수 내부만 PATCH /api/travel/logs/:id 요청으로 교체한다.
 */
export async function updateTravelLog(
  existingLog,
  { region, visitDate, visitEndDate = null, content, photos = [] },
) {
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
  const trimmedContent = String(content ?? '').trim()
  const normalizedEnd = visitEndDate && visitEndDate > visitDate ? visitEndDate : null
  const normalizedPhotos = (Array.isArray(photos) ? photos : []).map((photo, idx) => ({
    id: photo.id || `travel-photo-local-${Date.now()}-${localPhotoSeq++}`,
    photoUrl: photo.photoUrl,
    sortOrder: idx,
  }))

  const updated = {
    ...existingLog,
    region,
    visitDate,
    content: trimmedContent || null,
    photos: normalizedPhotos,
  }
  if (normalizedEnd) updated.visitEndDate = normalizedEnd
  else delete updated.visitEndDate

  return updated
}

/**
 * 등록된 여행 기록 삭제 (목 구현, DL-64).
 * 추후 DL-68(API 연결)에서 이 함수 내부만 DELETE /api/travel/logs/:id 요청으로 교체한다.
 */
export async function deleteTravelLog(logId) {
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
  return { id: logId }
}

/**
 * 포토 뷰 지역 대표 사진 변경 (목 구현, DL-65).
 * 추후 DL-68(API 연결)에서 이 함수 내부만 PUT /api/travel/regions/{region}/cover 요청으로 교체한다.
 */
export async function updateRegionCoverPhoto(regionCode, photoId) {
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
  return { region: regionCode, photoId }
}
