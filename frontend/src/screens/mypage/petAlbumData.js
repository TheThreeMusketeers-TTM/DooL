/**
 * 1년 서재 — 펫 성장 앨범 데이터 및 유틸 (DL-80, 5-2-3).
 *
 * - 기존 펫 성장 단계(Lv.1 알 ~ Lv.5 성체)에 맞춰 각 단계별 펫 모습과
 *   경험치로 도달한 날짜 기록을 앨범 카드 형태로 정리한다.
 * - 추후 펫 도메인 담당자의 실제 성장 이력 API 데이터를 바로 꽂을 수 있는 구조다.
 */

export const PET_STAGE_META = [
  { level: 1, label: '알', bg: '#F4F1E8', border: '#E2D9C5', accent: '#9B8765' },
  { level: 2, label: '아기', bg: '#FDF1F5', border: '#F5CEDB', accent: '#D96B91' },
  { level: 3, label: '어린이', bg: '#EFF8F3', border: '#CBE7D7', accent: '#4C9B7C' },
  { level: 4, label: '청소년', bg: '#F1EEF9', border: '#D5CDF0', accent: '#6B5EC4' },
  { level: 5, label: '성체', bg: '#FFF9E8', border: '#F2DDA1', accent: '#C98A1A' },
]

export function getPetStageMeta(level = 1) {
  const safe = Math.min(5, Math.max(1, Math.floor(Number(level) || 1)))
  return PET_STAGE_META[safe - 1]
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
  const firstMetDate = stages[0]?.reachedDate ?? null
  const latestStage = reached[reached.length - 1] ?? null
  return {
    reachedCount: reached.length,
    totalStages,
    percent: Math.round((reached.length / totalStages) * 100),
    firstMetDate,
    currentLevel: latestStage?.level ?? 1,
  }
}

/**
 * 펫 5단계 성장 앨범 초기 목 데이터 (DL-80).
 * - 홈의 현재 펫 종류(kind)와 이름(name), 착용 소품(accessory)을 반영해
 *   알 → 아기 → 어린이 → 청소년 → 성체 단계별 도달 날짜 앨범을 구성한다.
 */
export function createInitialPetAlbum(pet) {
  const kind = pet?.kind ?? 'HAM'
  const name = pet?.name ?? '햄찌'
  const accessory = pet?.accessory ?? null

  return {
    petKind: kind,
    petName: name,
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
        accessory: 'RIBBON',
        note: '쑥쑥 자라 활발한 어린이가 되었어요',
      },
      {
        level: 4,
        reachedDate: '2026-09-08',
        accessory: accessory ?? 'SCARF',
        note: '듬직한 청소년으로 멋지게 성장했어요',
      },
      {
        level: 5,
        reachedDate: null,
        accessory: null,
        note: '성체가 될 날을 기다리며 자라고 있어요',
      },
    ],
  }
}
