// 편지지 그림 규칙 (렌더링 라이브러리와 무관한 순수 계산)
// 편지지 PNG는 96×128이고 세 부분으로 나눠 그린다.
//   0~27줄: 머리 (꾸밈만 있고 글씨를 쓰지 않는다)
//   28~99줄: 줄칸. 8줄짜리 묶음이 9번 이어지고, 묶음 맨 아래 줄에 밑줄이 있다. 글씨 한 줄 = 묶음 하나
//   100~127줄: 꼬리 (꾸밈만)
// 편지가 9줄보다 길면 줄칸 첫 묶음(28~35줄)을 더 이어 붙여 늘린다. 그래서 줄칸에는 묶음마다 똑같이 반복되는 그림만 그린다.
// 그림을 바꿀 때 이 숫자를 지키면 앱 코드는 그대로 둬도 된다.
export const LETTER_PAPER = {
  width: 96,
  height: 128,
  top: 28, // 줄칸이 시작하는 줄
  band: 8, // 줄칸 묶음 하나(글씨 한 줄)의 높이
  bottom: 100, // 꼬리가 시작하는 줄
  lines: 9, // 그림에 그려 둔 줄칸 수
  textX: 9, // 글씨를 쓰기 시작하는 가로 위치
  textRight: 87, // 글씨가 넘지 않을 가로 위치
}

// 제목은 첫 줄에서 이만큼(도트) 위로 띄워 내용과 떨어뜨린다
export const TITLE_LIFT = 4

/**
 * 편지지를 lines줄짜리로 늘리거나 줄인 픽셀 (머리 + 줄칸 묶음 × lines + 꼬리).
 * @param {{ data: Uint8Array, width: number, height: number }} art 편지지 PNG 픽셀
 * @param {number} lines 줄칸 수 (1 이상)
 * @param {boolean} [plainTitle] true면 제목이 들어가는 첫 줄의 밑줄을 지운다
 */
export function stretchLetter(art, lines, plainTitle = false) {
  const { top, band, bottom } = LETTER_PAPER
  const rows = []
  for (let y = 0; y < top; y++) rows.push(y)
  for (let k = 0; k < Math.max(1, lines); k++) for (let j = 0; j < band; j++) rows.push(top + j)
  if (plainTitle) rows[top + band - 1] = top // 밑줄이 있는 줄을 빈 줄로
  for (let y = bottom; y < art.height; y++) rows.push(y)

  const rowBytes = art.width * 4
  const data = new Uint8Array(rows.length * rowBytes)
  rows.forEach((sy, dy) => data.set(art.data.subarray(sy * rowBytes, (sy + 1) * rowBytes), dy * rowBytes))
  return { data, width: art.width, height: rows.length }
}
