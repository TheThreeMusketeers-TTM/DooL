// 방 그림을 화면에 맞추는 계산
// 방 그림은 도트 그림이라 잘리지 않게 통째로 넣고, 도트 하나가 실제 화면 픽셀 정수 개가 되도록 배율을 맞춘다.

export const ROOM_WIDTH = 128
export const ROOM_HEIGHT = 184

/**
 * 주어진 영역 안에 방 그림이 잘리지 않게 들어가는 크기를 돌려준다.
 * @param {number} areaWidth  영역 가로 (dp)
 * @param {number} areaHeight 영역 세로 (dp)
 * @param {number} pixelRatio 기기 픽셀 비율 (PixelRatio.get())
 * @returns {{ scale: number, width: number, height: number }} scale은 도트 하나의 dp 크기
 */
export function fitRoom(areaWidth, areaHeight, pixelRatio = 1) {
  if (areaWidth <= 0 || areaHeight <= 0) return { scale: 0, width: 0, height: 0 }

  const fit = Math.min(areaWidth / ROOM_WIDTH, areaHeight / ROOM_HEIGHT)
  // 도트 하나 = 실제 픽셀 정수 개. 내림이라 영역을 넘지 않는다. 너무 작은 화면이면 그냥 맞춘다.
  const devicePixels = Math.floor(fit * pixelRatio)
  const scale = devicePixels >= 1 ? devicePixels / pixelRatio : fit

  return { scale, width: ROOM_WIDTH * scale, height: ROOM_HEIGHT * scale }
}
