// 집 앞 장면의 도트 도형. [색, x, y, 가로, 세로] 목록을 화면 크기(도트 수)에 맞춰 만든다

export const OUTSIDE_WIDTH = 128
export const OUTSIDE_HEIGHT = 224 // 아래 버튼에 가려지는 길까지 포함한 높이. 화면이 길면 하늘이, 짧으면 하늘이 잘린다

export const OUTSIDE_SPOTS = {
  pet: { x: 56, y: 162 },
  mailbox: { x: 87, y: 151, w: 21, h: 28 },
  count: { x: 97, y: 152 },
  say: { x: 65, y: 161 },
}

const MAILBOX = ['...ooooooo......', '..obbbbbbbo.....', '.obwbbbbbbbo....', '.obwbbbbbbbo....', '.obbbbeeebbo....', '.obbbbeeebbo....', '.obboooooobo....', '.obbbbbbbbbo....', '.obbbbbbbbbo....', '.odddddddddo....', '..ooooooooo.....', ...Array(9).fill('.....oPPo.......'), '....oooooo......']
const MAILBOX_PAL = { o: '#5e559f', b: '#b3a8e6', w: '#d8d1f5', d: '#9488cc', e: '#ffffff', P: '#c9a27a' }
const FLAG_UP = [['#ef6b6b', 103, 156, 2, 3], ['#ef6b6b', 105, 157, 1, 1], ['#5e559f', 102, 159, 1, 4], ['#5e559f', 100, 162, 2, 1]]
const FLAG_DOWN = [['#5e559f', 102, 162, 4, 1], ['#ef6b6b', 104, 163, 2, 3]]

// 길바닥 돌의 가로 위치. 네 줄마다 반복한다
const STONES = [[53, 60, 67, 74], [51, 58, 65, 72], [49, 56, 63, 70, 77], [47, 54, 61, 68, 75]]

/** 배경(하늘·집·마당). cols·rows는 장면의 도트 수 */
export function outsideRects(cols, rows) {
  const dx = Math.floor((cols - OUTSIDE_WIDTH) / 2)
  const dy = rows - OUTSIDE_HEIGHT
  const rects = []
  const add = (color, x, y, w, h) => rects.push([color, x + dx, y + dy, w, h])
  const across = (color, y, h) => rects.push([color, 0, y + dy, cols, h])

  rects.push(['#cfe8f8', 0, 0, cols, rows])
  across('#dcedf9', 110, 40)
  for (let y = 104; y < 110; y += 3) for (let x = (y % 2) * 2 - dx; x < cols - dx; x += 4) add('#dcedf9', x, y, 1, 1)

  // 해와 구름은 화면 길이와 상관없이 위쪽에 둔다
  const sky = (color, x, y, w, h) => rects.push([color, x + dx, y, w, h])
  sky('#ffe08a', 106, 18, 4, 12)
  sky('#ffe08a', 104, 20, 8, 8)
  sky('#ffe08a', 102, 22, 12, 4)
  for (const [x, y] of [[8, 30], [50, 20], [108, 40]]) {
    sky('#ffffff', x + 3, y, 8, 2)
    sky('#ffffff', x, y + 2, 15, 3)
    sky('#eef7fd', x + 2, y + 5, 11, 1)
  }

  // 울타리 뒤 덤불
  for (let cx = -Math.ceil(dx / 14) * 14 - 2; cx < cols - dx + 14; cx += 14) {
    const ry = Math.abs(cx / 14) % 2 < 1 ? 9 : 6
    for (let k = 0; k <= ry; k++) {
      const half = Math.round(10 * Math.sqrt(1 - ((ry - k) / (ry + 0.5)) ** 2))
      add('#b5dbb0', cx - half, 139 - ry + k, half * 2, 1)
    }
  }
  across('#b5dbb0', 140, 10)

  // 굴뚝보다 지붕을 먼저 그린다
  for (let y = 40; y < 78; y++) {
    const half = Math.min(46, Math.round(6 + ((y - 40) * 40) / 27))
    add(y >= 76 ? '#7268b0' : y % 6 === 4 ? '#8b80c9' : '#9d92da', 64 - half, y, half * 2, 1)
  }
  add('#c98f73', 82, 43, 8, 18)
  add('#a66f56', 81, 43, 10, 2)
  add('#ffffff', 61, 54, 6, 12)
  add('#ffffff', 59, 56, 10, 8)
  add('#bfe2f7', 61, 57, 6, 6)
  add('#bfe2f7', 60, 58, 8, 4)
  add('#ffffff', 63, 57, 2, 6)

  add('#fbf3e6', 26, 78, 76, 72)
  for (let y = 84; y < 150; y += 6) add('#f1e5d0', 26, y, 76, 1)
  add('#ecdcc4', 26, 78, 2, 72)
  add('#ecdcc4', 100, 78, 2, 72)

  for (const x of [31, 79]) {
    add('#ffffff', x, 88, 18, 20)
    add('#bfe2f7', x + 1, 89, 16, 18)
    add('#ffffff', x + 8, 89, 2, 18)
    add('#ffffff', x + 1, 97, 16, 2)
    add('#ffffff', x + 3, 91, 4, 2)
    for (let i = 0; i < 6; i++) {
      add('#7cc08f', x + i * 3, 105, 2, 1)
      add(['#f6a6bd', '#ffd166', '#e8789a'][i % 3], x + i * 3, 106, 2, 2)
    }
    add('#a07a55', x - 1, 108, 20, 4)
    add('#c99a6b', x - 1, 108, 20, 1)
  }

  add('#9d92da', 55, 108, 18, 1)
  add('#8b80c9', 52, 109, 24, 3)
  add('#9a744f', 55, 112, 18, 38)
  add('#b88a5a', 57, 114, 14, 36)
  add('#a07a55', 63, 114, 2, 36)
  add('#bfe2f7', 58, 117, 10, 6)
  add('#ffd166', 68, 132, 2, 2)

  across('#a8d5a2', 150, OUTSIDE_HEIGHT - 150)
  for (let y = 156; y < OUTSIDE_HEIGHT; y += 6) {
    for (let x = ((y / 6) % 2) * 3 - Math.ceil(dx / 6) * 6; x < cols - dx; x += 6) add('#97c692', x, y, 1, 1)
  }

  // 울타리. 현관 앞(44~85)은 비운다
  for (const y of [144, 149]) {
    add('#ffffff', -dx, y, 44 + dx, 2)
    add('#ffffff', 85, y, cols - dx - 85, 2)
  }
  const post = (x) => {
    add('#ffffff', x + 1, 137, 1, 1)
    add('#ffffff', x, 138, 3, 16)
    add('#d9cfc6', x, 154, 3, 1)
  }
  for (let x = 41; x > -dx - 5; x -= 5) post(x)
  for (let x = 85; x < cols - dx; x += 5) post(x)

  // 나무
  add('#9a744f', 10, 120, 4, 32)
  add('#7d5c3e', 10, 120, 1, 32)
  for (let y = -13; y <= 13; y++) {
    const half = Math.round(15 * Math.sqrt(1 - (y / 13.5) ** 2))
    add('#7cc08f', 13 - half, 110 + y, half * 2, 1)
    for (let x = -half; x < half; x++) if ((x + y + 100) % 5 === 0) add('#6fb182', 13 + x, 110 + y, 1, 1)
  }
  for (const [x, y] of [[8, 104], [17, 110], [5, 117]]) add('#f6a6bd', x, y, 2, 2)

  for (let r = 0; 162 + r * 6 < OUTSIDE_HEIGHT; r++) {
    for (const x of STONES[r % STONES.length]) {
      add('#e8ddd2', x, 162 + r * 6, 5, 3)
      add('#d3c4b6', x, 165 + r * 6, 5, 1)
    }
  }
  return rects
}

/** 우체통. 새 편지가 있으면 깃발이 올라간다 */
export function mailboxRects(cols, rows, raised) {
  const dx = Math.floor((cols - OUTSIDE_WIDTH) / 2)
  const dy = rows - OUTSIDE_HEIGHT
  const rects = [['rgba(40, 80, 40, 0.18)', 92, 175, 12, 2], ['rgba(80, 60, 70, 0.16)', 58, 181, 12, 2]]
  MAILBOX.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && rects.push([MAILBOX_PAL[c], 90 + x, 155 + y, 1, 1])))
  rects.push(...(raised ? FLAG_UP : FLAG_DOWN))
  return rects.map(([color, x, y, w, h]) => [color, x + dx, y + dy, w, h])
}
