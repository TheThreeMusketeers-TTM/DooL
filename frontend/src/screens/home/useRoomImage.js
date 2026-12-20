import { ROOM_SPRITES, WALL_SPRITES, FLOOR_SPRITES } from '../../pixel/sprites.js'
import { usePixelImage } from '../../pixel/useComposedImage.js'
import { decorateRoom, extendRoom } from './roomLayout.js'

/**
 * 방 배경 Skia 이미지 (벽·바닥 색과 벽지·바닥 무늬를 입힌 방 그림). 준비될 때까지 null.
 * @param {{ background, wall?, floor?, wallColor?, floorColor? }} room 벽지·바닥이 기본(무늬 그림이 없는 이름)이면 색만 바꾼다
 * @param {{ cols, rows, artX, artY }} [layout] 주면 sceneLayout() 크기로 늘린 그림 (홈 화면), 없으면 방 그림 크기 그대로 (꾸미기)
 */
export function useRoomImage({ background, wall, floor, wallColor, floorColor }, layout) {
  const roomSource = ROOM_SPRITES[background]
  const wallSource = WALL_SPRITES[wall]
  const floorSource = FLOOR_SPRITES[floor]
  const sources = roomSource ? [roomSource, wallSource, floorSource].filter(Boolean) : []
  const size = layout ? `${layout.cols}x${layout.rows}` : 'art'

  return usePixelImage(`room|${background}|${wallSource ? wall : ''}|${floorSource ? floor : ''}|${wallColor ?? ''}|${floorColor ?? ''}|${size}`, sources, ([art, ...tiles]) => {
    const wallTile = wallSource ? tiles.shift() : undefined
    const floorTile = floorSource ? tiles.shift() : undefined
    const decorated = decorateRoom(art, { wallColor, floorColor, wallTile, floorTile })
    return layout ? extendRoom(decorated, layout) : decorated
  })
}
