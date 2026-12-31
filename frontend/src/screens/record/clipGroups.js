export const DAY_MINUTES = 24 * 60
// 이만큼(분) 안에 찍은 것은 하나로 묶는다
const MERGE_MINUTES = 40

/**
 * 시계판의 동그라미. 40분 안이거나 그려 놓으면 닿는 것을, 가장 가까운 둘부터 하나로 묶는다. 자정 앞뒤도 이어서 본다.
 * @param {{ minuteOfDay: number }[]} clips 찍은 순서대로
 * @param {number} ring 동그라미가 놓이는 원의 반지름
 * @param {number} room 두 동그라미 가운데가 이보다 가까우면 닿는다
 * @returns {{ minute: number, clips: object[] }[]} minute은 동그라미 자리 (묶인 시각들의 한가운데)
 */
export function groupClips(clips, ring, room) {
  const limit = Math.max(MERGE_MINUTES, (Math.asin(room / 2 / ring) / Math.PI) * DAY_MINUTES)
  // 자정을 넘어 묶이면 to가 1440을 넘는다
  const groups = clips.map((clip) => ({ from: clip.minuteOfDay, to: clip.minuteOfDay, clips: [clip] }))
  const middle = ({ from, to }) => ((from + to) / 2) % DAY_MINUTES
  while (groups.length > 1) {
    const gaps = groups.map((group, i) => minutesApart(middle(group), middle(groups[(i + 1) % groups.length])))
    const nearest = gaps.indexOf(Math.min(...gaps))
    if (gaps[nearest] > limit) break
    const a = groups[nearest]
    const [b] = groups.splice((nearest + 1) % groups.length, 1)
    a.to = b.to < a.from ? b.to + DAY_MINUTES : b.to
    a.clips = [...a.clips, ...b.clips].sort((x, y) => x.minuteOfDay - y.minuteOfDay)
  }
  return groups.map((group) => ({ minute: middle(group), clips: group.clips }))
}

/**
 * 클립을 찍은 순서 그대로 동그라미별로 나눈다. 자정 앞뒤가 묶인 동그라미는 하루의 처음과 끝으로 떨어져 있어 둘로 나뉜다.
 * @param {{ id: number }[]} clips 찍은 순서대로
 * @param {{ id: number }[][]} groups 동그라미마다 든 클립
 * @returns {object[][]}
 */
export function splitByGroup(clips, groups) {
  const groupOf = (clip) => groups.findIndex((group) => group.some(({ id }) => id === clip.id))
  const parts = []
  clips.forEach((clip, i) => {
    if (i > 0 && groupOf(clip) === groupOf(clips[i - 1])) parts.at(-1).push(clip)
    else parts.push([clip])
  })
  return parts
}

// 두 시각 사이가 몇 분인지 (자정을 넘어 가까운 쪽으로)
export function minutesApart(a, b) {
  const gap = Math.abs(a - b)
  return Math.min(gap, DAY_MINUTES - gap)
}

// 24시간을 한 바퀴로 본 자리. 0시가 위, 시계 방향
export function pointAt(center, minute, radius) {
  const angle = (minute / DAY_MINUTES) * 2 * Math.PI
  return { x: center + radius * Math.sin(angle), y: center - radius * Math.cos(angle) }
}

/** 0시부터 센 분 → '7:05' */
export const clipTime = (minute) => `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`

/** 찍은 날 → '12.27' */
export const clipDate = (clip) => shortDate(clip.createdAt)

/** '2026-12-27...' → '12.27' */
export const shortDate = (date) => date.slice(5, 10).replace('-', '.')

/** 초 → '0:42' */
export function clipLength(seconds) {
  const whole = Math.round(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
