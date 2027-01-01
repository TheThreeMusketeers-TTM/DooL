// 지급 숫자는 서버 RewardRules와 같은 값을 쓴다
export const STREAK_DAYS = 7
const MISSION_SNACKS = 1
const LEVEL_UP_COINS = { 2: 30, 3: 50, 4: 80, 5: 150 }

export const levelUpCoins = (level) => LEVEL_UP_COINS[level] ?? 0

/** 이번 7칸에 찍힌 도장 수. 오늘 7일째를 채웠으면 7 */
export function stampsOf({ streak, week }) {
  const today = week[week.length - 1]
  if (today.me && today.partner && streak > 0) return ((streak - 1) % STREAK_DAYS) + 1
  return streak % STREAK_DAYS
}

/** 지난번에 본 것보다 새로 받은 보상 글. 없으면 null */
export function rewardNotice(prev, next) {
  const before = prev?.week[prev.week.length - 1]
  const after = next.week[next.week.length - 1]
  if (!before || before.date !== after.date) return null
  const rewards = []
  if (after.me && !before.me) rewards.push(`간식 ${MISSION_SNACKS}개`)
  if (after.me && after.partner && !(before.me && before.partner)) {
    rewards.push(`코인 ${next.dailyCoins}`)
    if (stampsOf(next) === STREAK_DAYS) rewards.push(`${STREAK_DAYS}일 연속 코인 ${next.bonusCoins}`)
  }
  return rewards.length ? rewards.join(' · ') : null
}
