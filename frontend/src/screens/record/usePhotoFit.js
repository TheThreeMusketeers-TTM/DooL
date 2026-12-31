import { useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { TILE_RATIO } from './PhotoPair.js'

const SIDES_AND_GAP = 24 * 2 + 10 // 화면 좌우 여백과 사진 사이
const MIN_SCALE = 0.6 // 이보다 줄여야 하면 그냥 스크롤한다

/**
 * 작은 폰에서 사진 아래의 콕 찌르기 카드가 화면 밖으로 밀리지 않게, 모자란 만큼만 사진을 낮춘다.
 * @param {boolean} on 콕 찌르기 카드가 있는 사진 질문인지
 * @param {number} bottom 카드 아래에 남길 여백
 * @returns {{ tileHeight: number|undefined, onViewLayout, onCardLayout }} tileHeight가 undefined면 원래 비율로 충분하다
 */
export function usePhotoFit(on, bottom) {
  const { width } = useWindowDimensions()
  const [view, setView] = useState(null) // 보이는 영역의 높이
  const [rest, setRest] = useState(null) // 사진을 뺀 나머지의 높이
  const full = (width - SIDES_AND_GAP) / 2 / TILE_RATIO
  const room = on && view !== null && rest !== null ? view - rest : full
  const tileHeight = room < full ? Math.max(full * MIN_SCALE, room) : undefined

  return {
    tileHeight,
    onViewLayout: (e) => setView(e.nativeEvent.layout.height),
    onCardLayout: (e) => {
      const { y, height } = e.nativeEvent.layout
      const next = y + height + bottom - (tileHeight ?? full)
      // 소수점 반올림 때문에 1보다 작게 달라진 것은 다시 재지 않는다
      setRest((prev) => (prev !== null && Math.abs(prev - next) < 1 ? prev : next))
    },
  }
}
