// 펫 성장 규칙. 서버(DL-18·19)와 같은 숫자를 쓴다. 숫자를 바꾸면 서버도 같이 바꾼다.
// 레벨은 1(알)부터 5(성체)까지이고, 레벨이 곧 펫의 모습(단계)이다.

export const MAX_LEVEL = 5
export const STROKE_EXP = 5 // 쓰다듬기 한 번
export const STROKES_PER_DAY = 3 // 한 사람당 하루 쓰다듬기 횟수
export const SNACK_EXP = 20 // 간식 하나

// 이 레벨에서 다음 레벨까지 필요한 경험치.
// 두 사람이 매일 쓰다듬기를 다 하면 하루 30, 간식까지 하나 주면 하루 50쯤 오른다.
// 알은 쓰다듬기로만 깨우니 약 3일, 아기 약 2주, 어린이 약 1달, 청소년 약 2달 → 성체까지 약 3달 반
const EXP_TO_NEXT = { 1: 90, 2: 700, 3: 1500, 4: 3000 }

const STAGE_NAMES = { 1: '알', 2: '아기', 3: '어린이', 4: '청소년', 5: '성체' }

const clampLevel = (level) => Math.min(MAX_LEVEL, Math.max(1, Math.floor(level || 1)))

export const stageName = (level) => STAGE_NAMES[clampLevel(level)]
export const isGrown = (level) => clampLevel(level) >= MAX_LEVEL
export const expToNext = (level) => EXP_TO_NEXT[clampLevel(level)] ?? 0

/** 경험치 바에 채울 비율(0~1). 다 큰 펫은 1 */
export function expRatio({ level, exp }) {
  if (isGrown(level)) return 1
  return Math.max(0, Math.min(1, (exp ?? 0) / expToNext(level)))
}

/**
 * 경험치를 더한다. 다음 레벨 필요량을 넘으면 레벨이 오르고 남는 경험치는 다음 레벨로 넘긴다.
 * 다 큰 펫(Lv5)은 경험치를 더 쌓지 않는다.
 * @returns {{ level: number, exp: number, leveledUp: boolean }}
 */
export function addExp({ level, exp }, amount) {
  let nextLevel = clampLevel(level)
  if (nextLevel >= MAX_LEVEL) return { level: MAX_LEVEL, exp: 0, leveledUp: false }

  let nextExp = Math.max(0, (exp ?? 0) + amount)
  while (nextLevel < MAX_LEVEL && nextExp >= EXP_TO_NEXT[nextLevel]) {
    nextExp -= EXP_TO_NEXT[nextLevel]
    nextLevel += 1
  }
  if (nextLevel >= MAX_LEVEL) nextExp = 0
  return { level: nextLevel, exp: nextExp, leveledUp: nextLevel > clampLevel(level) }
}
