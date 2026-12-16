import Svg, { Rect } from 'react-native-svg'
import { PIXEL_ICONS } from './pixelIcons.js'

// 한 줄에서 같은 색이 이어지는 칸은 사각형 하나로 묶는다 (그릴 요소 수를 줄이려고)
function toRects({ rows, pal }) {
  const rects = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const color = pal[row[x]]
      let end = x + 1
      while (color && end < row.length && row[end] === row[x]) end += 1
      if (color) rects.push({ x, y, w: end - x, color })
      x = end
    }
  })
  return rects
}

const cache = new Map()

/**
 * 도트 아이콘. 도트가 뭉개지지 않게 사각형으로 그린다.
 * @param {string} props.name  아이콘 이름 (pixelIcons.js의 키)
 * @param {number} props.width 그릴 가로 크기(dp). 세로는 비율대로
 */
export default function PixelIcon({ name, width }) {
  const icon = PIXEL_ICONS[name]
  if (!icon) return null
  if (!cache.has(name)) cache.set(name, toRects(icon))

  const cols = icon.rows[0].length
  const lines = icon.rows.length
  return (
    <Svg width={width} height={(width * lines) / cols} viewBox={`0 0 ${cols} ${lines}`} shapeRendering="crispEdges">
      {cache.get(name).map((r, i) => (
        <Rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.color} />
      ))}
    </Svg>
  )
}
