import { hasServer, request } from './client.js'

// 서버 없이 볼 때: 어제까지 3일 연속
function mockStreak() {
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - i))
    const done = i >= 3 && i < 6
    return { date: date.toDateString(), me: done, partner: done }
  })
  return { streak: 3, daysToBonus: 4, bonusCoins: 60, dailyCoins: 20, week }
}

/** @returns {Promise<{ streak, daysToBonus, bonusCoins, dailyCoins, week: { date, me, partner }[] }>} week의 끝이 오늘 */
export async function fetchStreak() {
  return hasServer ? request('GET', '/api/rewards/streak') : mockStreak()
}
