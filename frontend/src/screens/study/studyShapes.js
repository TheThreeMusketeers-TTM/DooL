// 공부방 장면의 도트 도형. 좌표는 방 그림(128×184) 기준이고 [색, x, y, 가로, 세로] 목록이다

export const STUDY_SPOTS = {
  me: { x: 24, y: 109, tag: { x: 36, y: 113 } },
  partner: { x: 80, y: 109, tag: { x: 92, y: 113 } },
  pet: { x: 55, y: 160 },
  board: { x: 26, y: 18, w: 76, h: 56 },
}

const WOOD = { line: '#7d5c3e', wood: '#c99a6b', hi: '#e0b688' }

function corkBoard() {
  const [x, y, w, h] = [18, 10, 92, 72]
  const rects = [
    ['rgba(80, 70, 110, 0.14)', x + 2, y + h, w - 2, 2],
    [WOOD.line, x + 1, y, w - 2, h],
    [WOOD.line, x, y + 1, w, h - 2],
    [WOOD.wood, x + 1, y + 1, w - 2, h - 2],
    [WOOD.hi, x + 1, y + 1, w - 2, 1],
    [WOOD.line, x + 3, y + 3, w - 6, h - 6],
    ['#dcb68a', x + 4, y + 4, w - 8, h - 8],
    ['#c99f72', x + 4, y + 4, w - 8, 1],
  ]
  // 코르크 알갱이 (늘 같은 자리에 찍히는 난수)
  let n = 7
  const rnd = (m) => (n = (n * 1103515245 + 12345) % 2147483648) % 65536 % m
  for (let i = 0; i < 520; i++) {
    const dx = rnd(84)
    const dy = rnd(63)
    rects.push([i % 2 ? '#c99f72' : '#ecd2b0', 22 + dx, 15 + dy, 1, 1])
  }
  rects.push(['rgba(90, 60, 30, 0.25)', 27, 19, 76, 56], ['#fffdf8', 26, 18, 76, 56])
  for (const [color, px] of [['#e8789a', 28], ['#7b72c4', 97]]) rects.push([color, px, 16, 3, 3], ['#ffffff', px, 16, 1, 1])
  return rects
}

export const BOARD_RECTS = corkBoard()

// 스탠드 뒤의 은은한 빛
const glow = (x) => [0, 1, 2, 3].map((k) => ['rgba(255, 226, 150, 0.12)', x - 14 + k * 3, 118 + k * 3, 28 - k * 6, 22 - k * 3])

/** 캐릭터 뒤의 스탠드 빛. 내 쪽은 내가 앉아 있을 때만 켠다 */
export const GLOW_RECTS = { both: [...glow(18), ...glow(110)], partnerOnly: glow(110) }

// 가운데 (cx, cy)인 타원의 줄마다 paint(y, 반너비, 가운데에서 떨어진 줄 수)를 부른다
function eachRow(cy, rx, ry, paint) {
  for (let dy = -ry; dy <= ry; dy++) paint(cy + dy, Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) ** 2)), dy)
}

function rug() {
  const rects = []
  eachRow(178, 20, 6, (y, half, dy) => {
    for (let x = -half; x < half; x++) {
      const edge = x <= -half + 1 || x >= half - 2 || Math.abs(dy) === 6
      const inner = (x <= -half + 4 || x >= half - 5) && Math.abs(dy) < 5
      rects.push([edge ? '#b3a8e6' : inner && (x + dy) % 2 === 0 ? '#cfc6ee' : '#e9e5f7', 64 + x, y, 1, 1])
    }
  })
  return rects
}

function desk() {
  const rects = [
    ['#7d5c3e', 8, 137, 112, 1], ['#c99a6b', 8, 138, 112, 3], ['#a07a55', 8, 141, 112, 1],
    ['#b88a5a', 12, 142, 104, 14], ['#a07a55', 12, 155, 104, 1],
  ]
  for (const x of [26, 58]) rects.push(['#a07a55', x, 145, 12, 7], ['#d9b48a', x + 5, 148, 3, 1])
  rects.push(['#7d5c3e', 12, 156, 4, 8], ['#7d5c3e', 112, 156, 4, 8])
  for (const x of [16, 110]) rects.push(['#f2c66d', x - 4, 124, 9, 4], ['#ffe3a3', x - 3, 123, 7, 1], ['#7d6a8f', x, 128, 1, 9], ['#7d6a8f', x - 2, 136, 5, 1])
  for (const x of [30, 84]) rects.push(['#ffffff', x, 135, 14, 3], ['#e6e0ef', x + 7, 135, 1, 3], ['#c9bcd8', x + 2, 136, 4, 1], ['#c9bcd8', x + 9, 136, 3, 1])
  rects.push(['#e98aa6', 50, 132, 10, 2], ['#a5c8ec', 51, 130, 9, 2], ['#ffd166', 50, 128, 10, 2], ['#ffffff', 50, 128, 10, 1])
  rects.push(['#ffffff', 68, 131, 5, 6], ['#ffffff', 73, 133, 2, 2], ['#c7b9d6', 68, 131, 5, 1])
  return rects
}

const SHADOW = 'rgba(80, 60, 70, 0.16)'

/** 캐릭터 앞에 그릴 것: 책상과 책, 펫이 앉는 카펫 */
export const FRONT_RECTS = [...desk(), ...rug(), [SHADOW, 58, 179, 12, 2], [SHADOW, 56, 180, 16, 1]]

const MOON = ['...yyyy...', '..yyyyyy..', '.yyyyhyyy.', 'yyyyyyyyyy', 'yyhyyyyyyy', 'yyyyyyyhyy', 'yyyyyyyyyy', '.yyyyyyyy.', '..yyyyyy..', '...yyyy...']
const STARS = [[6, 6], [15, 14], [9, 27], [19, 5], [29, 30], [42, 26], [27, 17], [16, 36], [38, 38]]

/** 공부 중 화면: 어두운 방 위에 켜는 스탠드 불빛과 달이 보이는 창문 */
export function nightRects() {
  const rects = []
  for (const cx of [17, 111]) {
    for (let k = 0; k < 7; k++) {
      eachRow(127, 30 - k * 4, 24 - k * 3, (y, half) => rects.push(['rgba(255, 205, 120, 0.04)', cx - half, y, half * 2, 1]))
    }
  }
  for (const x of [16, 110]) rects.push(['#ffd98a', x - 4, 124, 9, 4], ['#fff0c4', x - 3, 123, 7, 1])
  const [x, y, w, h] = [40, 30, 48, 46]
  rects.push(['#4d4680', x - 2, y - 2, w + 4, h + 4], ['#8f86c4', x - 1, y - 1, w + 2, h + 2])
  rects.push(['#2b2a55', x, y, w, h], ['#34336a', x, y + 22, w, h - 22], ['#3e3d7a', x, y + 34, w, h - 34])
  for (const [a, b] of STARS) rects.push(['#fff4cf', x + a, y + b, 1, 1])
  MOON.forEach((row, dy) => [...row].forEach((c, dx) => c !== '.' && rects.push([c === 'y' ? '#ffe9ac' : '#f3d488', x + 31 + dx, y + 7 + dy, 1, 1])))
  rects.push(['#8f86c4', x + 23, y, 2, h], ['#8f86c4', x, y + 22, w, 2])
  rects.push(['#a79ed8', x - 4, y + h + 1, w + 8, 2], ['#6d65a6', x - 4, y + h + 3, w + 8, 1])
  return rects
}
