// 팀 펫 그림(20×20)에서 실제로 칠해진 부분. [왼쪽, 위, 너비, 높이] 도트.
// 그림을 고치면 이 값도 같이 맞춘다 (틀려도 가운데에서 조금 벗어날 뿐이다)
const EGG = [3, 6, 12, 14]
const BOUNDS = {
  HAM: { 2: [3, 7, 12, 13], 3: [4, 9, 10, 11], 4: [2, 6, 14, 14], 5: [1, 2, 16, 18] },
  PENG: { 2: [3, 8, 12, 12], 3: [4, 9, 10, 11], 4: [2, 7, 14, 13], 5: [1, 2, 16, 18] },
  OTTER: { 2: [3, 7, 12, 13], 3: [3, 10, 12, 10], 4: [2, 6, 14, 14], 5: [1, 3, 16, 17] },
  REDPANDA: { 2: [3, 7, 12, 13], 3: [4, 9, 13, 11], 4: [2, 6, 16, 14], 5: [1, 2, 19, 18] },
  HEDGEHOG: { 2: [3, 8, 12, 12], 3: [3, 10, 12, 10], 4: [2, 6, 14, 14], 5: [1, 1, 16, 19] },
  CAPY: { 2: [3, 7, 12, 13], 3: [4, 10, 10, 10], 4: [2, 7, 14, 13], 5: [1, 2, 16, 18] },
}

/**
 * 펫의 보이는 모양이 상자 정가운데에 오는 배율과 자리.
 * 도트 하나가 화면 픽셀로 딱 떨어지게 맞춰서 도트 크기가 들쭉날쭉해지지 않는다.
 * @param {number} box 정사각형 상자의 한 변
 * @param {number} size 보이는 모양의 긴 쪽 길이
 * @param {(n: number) => number} round 화면 픽셀에 맞추는 함수 (PixelRatio.roundToNearestPixel)
 */
export function centerPet(kind, level, box, size, round) {
  const [x, y, w, h] = level <= 1 ? EGG : (BOUNDS[kind]?.[level] ?? BOUNDS.HAM[5])
  const scale = round(size / Math.max(w, h))
  return { scale, left: round(box / 2 - (x + w / 2) * scale), top: round(box / 2 - (y + h / 2) * scale) }
}
