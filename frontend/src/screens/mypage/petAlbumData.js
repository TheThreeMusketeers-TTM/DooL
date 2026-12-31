/**
 * 1년 서재 — 다중 펫 성장 앨범 데이터 및 유틸 (DL-80, DL-108).
 *
 * - 처음 만난 순서(1호 → 2호 → ... → 현재 키우는 펫)로 모든 펫을 정리하고,
 *   각 펫의 상태(키우는 중 / 함께 사는 중 / 독립)와 5단계(알~성체) 도달 날짜를 제공한다.
 */

export const PET_STAGE_META = [
  { level: 1, label: '알', bg: '#F4F1E8', border: '#E2D9C5', accent: '#9B8765' },
  { level: 2, label: '아기', bg: '#FDF1F5', border: '#F5CEDB', accent: '#D96B91' },
  { level: 3, label: '어린이', bg: '#EFF8F3', border: '#CBE7D7', accent: '#4C9B7C' },
  { level: 4, label: '청소년', bg: '#F1EEF9', border: '#D5CDF0', accent: '#6B5EC4' },
  { level: 5, label: '성체', bg: '#FFF9E8', border: '#F2DDA1', accent: '#C98A1A' },
]

export const PET_STATUS_META = {
  GROWING: {
    key: 'GROWING',
    label: '키우는 중',
    bg: '#F1EEF9',
    border: '#D5CDF0',
    textColor: '#5B49A3',
  },
  IN_ROOM: {
    key: 'IN_ROOM',
    label: '함께 사는 중',
    bg: '#EFF8F3',
    border: '#CBE7D7',
    textColor: '#2E7D5E',
  },
  INDEPENDENT: {
    key: 'INDEPENDENT',
    label: '독립',
    bg: '#FFF6E8',
    border: '#F0D9B0',
    textColor: '#A36B16',
  },
}

export const PET_STATUS_FILTERS = [
  { key: 'ALL', label: '전체' },
  { key: 'GROWING', label: '키우는 중' },
  { key: 'IN_ROOM', label: '함께 사는 중' },
  { key: 'INDEPENDENT', label: '독립' },
]

export function getPetStageMeta(level = 1) {
  const safe = Math.min(5, Math.max(1, Math.floor(Number(level) || 1)))
  return PET_STAGE_META[safe - 1]
}

export function getPetStatusMeta(status = 'GROWING') {
  return PET_STATUS_META[status] ?? PET_STATUS_META.GROWING
}

export function formatAlbumDateShort(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return ''
  const parts = dateStr.split('-')
  if (parts.length !== 3) return dateStr
  return `${parts[1]}.${parts[2]}`
}

export function formatAlbumDateFull(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return ''
  return dateStr.replaceAll('-', '.')
}

/** 두 날짜('YYYY-MM-DD') 사이의 일수 차이를 계산한다 */
export function daysBetweenDates(startStr, endStr) {
  if (!startStr || !endStr) return null
  const [sy, sm, sd] = startStr.split('-').map(Number)
  const [ey, em, ed] = endStr.split('-').map(Number)
  if (!sy || !ey) return null
  const diff = Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86400000)
  return diff >= 0 ? diff : null
}

export function summarizePetAlbum(album) {
  const stages = Array.isArray(album?.stages) ? album.stages : []
  const reached = stages.filter((s) => Boolean(s.reachedDate))
  const totalStages = stages.length || PET_STAGE_META.length
  const firstMetDate = album?.firstMetDate ?? stages[0]?.reachedDate ?? null
  const latestStage = reached[reached.length - 1] ?? null
  const pastCount = Array.isArray(album?.pastPets) ? album.pastPets.length : 0
  return {
    reachedCount: reached.length,
    totalStages,
    percent: Math.round((reached.length / totalStages) * 100),
    firstMetDate,
    currentLevel: album?.currentLevel ?? latestStage?.level ?? 1,
    totalPetCount: (album ? 1 : 0) + pastCount,
  }
}

function resolveLatestStageInfo(stages = [], fallbackLevel = 1) {
  const reached = stages.filter((s) => Boolean(s.reachedDate))
  const latest = reached[reached.length - 1] ?? null
  return {
    level: latest?.level ?? fallbackLevel,
    accessory: latest?.accessory ?? null,
    reachedCount: reached.length,
    totalStages: stages.length || PET_STAGE_META.length,
  }
}

/**
 * 서버/목 PetAlbum 응답을 처음 만난 순서(1호 → 2호 → ... → 현재 펫)의 펫 목록으로 변환한다 (DL-108).
 * - 백엔드 pastPets는 최근순(id DESC)으로 내려오므로 역순으로 뒤집어 1호 펫부터 정렬한다.
 */
export function buildPetAlbumEntries(album) {
  if (!album) return []

  const rawPast = Array.isArray(album.pastPets) ? album.pastPets : []
  const chronologicalPast = [...rawPast].reverse()

  const pastEntries = chronologicalPast.map((past, idx) => {
    const stages = Array.isArray(past.stages) ? past.stages : []
    const latest = resolveLatestStageInfo(stages, 5)
    return {
      id: past.id ?? `past-${idx + 1}`,
      order: idx + 1,
      status: past.inRoom ? 'IN_ROOM' : 'INDEPENDENT',
      isCurrent: false,
      inRoom: Boolean(past.inRoom),
      petKind: past.petKind ?? 'HAM',
      petName: past.petName || '우리 펫',
      currentLevel: latest.level,
      latestAccessory: latest.accessory,
      firstMetDate: past.firstMetDate ?? stages[0]?.reachedDate ?? null,
      reachedCount: latest.reachedCount,
      totalStages: latest.totalStages,
      stages,
    }
  })

  const currentStages = Array.isArray(album.stages) ? album.stages : []
  const currentLatest = resolveLatestStageInfo(currentStages, album.currentLevel ?? 1)
  const currentEntry = {
    id: 'current',
    order: pastEntries.length + 1,
    status: 'GROWING',
    isCurrent: true,
    inRoom: true,
    petKind: album.petKind ?? 'HAM',
    petName: album.petName || (currentLatest.level <= 1 ? '알' : '우리 펫'),
    currentLevel: album.currentLevel ?? currentLatest.level,
    latestAccessory: currentLatest.accessory,
    firstMetDate: album.firstMetDate ?? currentStages[0]?.reachedDate ?? null,
    reachedCount: currentLatest.reachedCount,
    totalStages: currentLatest.totalStages,
    stages: currentStages,
  }

  return [...pastEntries, currentEntry]
}

export function filterPetAlbumEntries(entries = [], statusFilter = 'ALL') {
  if (!statusFilter || statusFilter === 'ALL') return entries
  return entries.filter((entry) => entry.status === statusFilter)
}

export function summarizePetCollection(entries = []) {
  const growingCount = entries.filter((e) => e.status === 'GROWING').length
  const inRoomCount = entries.filter((e) => e.status === 'IN_ROOM').length
  const independentCount = entries.filter((e) => e.status === 'INDEPENDENT').length
  const firstPetMetDate = entries[0]?.firstMetDate ?? null
  return {
    totalCount: entries.length,
    growingCount,
    inRoomCount,
    independentCount,
    firstPetMetDate,
  }
}

/**
 * 펫 5단계 성장 앨범 초기 목 데이터 (DL-80, DL-108).
 * - 서버 주소가 없는 로컬/프리뷰 모드에서도 다중 펫 목록과 상세 앨범을 바로 확인할 수 있게 구성한다.
 */
export function createInitialPetAlbum(pet) {
  const kind = pet?.kind ?? 'HAM'
  const name = pet?.name ?? '햄찌'

  return {
    petKind: kind,
    petName: name,
    currentLevel: pet?.level ?? 4,
    firstMetDate: '2026-07-01',
    stages: [
      {
        level: 1,
        reachedDate: '2026-07-01',
        accessory: null,
        note: '우리 방에 첫 알이 도착한 날',
      },
      {
        level: 2,
        reachedDate: '2026-07-05',
        accessory: null,
        note: '따끈한 알에서 깨어나 아기가 되었어요',
      },
      {
        level: 3,
        reachedDate: '2026-07-24',
        accessory: null,
        note: '쑥쑥 자라 활발한 어린이가 되었어요',
      },
      {
        level: 4,
        reachedDate: '2026-09-08',
        accessory: null,
        note: '듬직한 청소년으로 멋지게 성장했어요',
      },
      {
        level: 5,
        reachedDate: null,
        accessory: null,
        note: '성체가 될 날을 기다리며 자라고 있어요',
      },
    ],
    // 최근순(백엔드 응답과 동일한 순서): buildPetAlbumEntries에서 1호(가장 오래된 펫)부터 정렬된다
    pastPets: [
      {
        id: 'mock-past-2',
        petKind: 'OTTER',
        petName: '달수',
        inRoom: true,
        firstMetDate: '2026-03-10',
        stages: [
          { level: 1, reachedDate: '2026-03-10', accessory: null, note: '우리 방에 첫 알이 도착한 날' },
          { level: 2, reachedDate: '2026-03-14', accessory: null, note: '따끈한 알에서 깨어나 아기가 되었어요' },
          { level: 3, reachedDate: '2026-04-02', accessory: null, note: '쑥쑥 자라 활발한 어린이가 되었어요' },
          { level: 4, reachedDate: '2026-05-01', accessory: null, note: '듬직한 청소년으로 멋지게 성장했어요' },
          { level: 5, reachedDate: '2026-06-18', accessory: null, note: '사랑으로 가득 자라 성체가 되었어요' },
        ],
      },
      {
        id: 'mock-past-1',
        petKind: 'PENG',
        petName: '펭구',
        inRoom: false,
        firstMetDate: '2025-11-05',
        stages: [
          { level: 1, reachedDate: '2025-11-05', accessory: null, note: '우리 방에 첫 알이 도착한 날' },
          { level: 2, reachedDate: '2025-11-09', accessory: null, note: '따끈한 알에서 깨어나 아기가 되었어요' },
          { level: 3, reachedDate: '2025-11-28', accessory: null, note: '쑥쑥 자라 활발한 어린이가 되었어요' },
          { level: 4, reachedDate: '2026-01-03', accessory: null, note: '듬직한 청소년으로 멋지게 성장했어요' },
          { level: 5, reachedDate: '2026-02-20', accessory: null, note: '사랑으로 가득 자라 성체가 되었어요' },
        ],
      },
    ],
  }
}
