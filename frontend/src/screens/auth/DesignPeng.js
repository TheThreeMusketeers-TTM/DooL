import Svg, { Rect } from 'react-native-svg'
import { colors } from '../../theme/colors.js'

// 로그인 장면의 펭펭 (보라 모자). 디자인 "완전 최종 · 로그인"의 펭펭 그림(box-shadow 픽셀)을 좌표·색 그대로 옮겼다.
// 디자인은 이 그림 하나를 작은 펭펭·큰 펭펭에 도트 크기만 달리해서 쓴다. 16×18 도트, 한 글자 = 한 도트, '.'은 빈칸.
// 색은 펫 그림(pet/PENG.png)에 쓰인 색과 같다. 흰색만 팀 색(colors.white)으로 쓴다.

export const DESIGN_PENG_WIDTH = 16
export const DESIGN_PENG_HEIGHT = 18

const PALETTE = {
  a: '#2A3250', // 테두리
  b: '#D8CFF7', // 모자 밝은 보라
  c: '#B3A8E6', // 모자 보라
  d: '#9488CC', // 모자 어두운 보라
  e: '#3C4A72', // 몸
  f: colors.white, // 배·얼굴
  g: '#3A2622', // 눈
  h: '#F4A5A0', // 볼
  i: '#F2A24F', // 부리·발
  j: '#E3E3E8', // 배 아래 그림자
}

const ROWS = [
  '......aaaa......',
  '.....abbbba.....',
  '...aaaaaaaaaa...',
  '..acccccccccca..',
  '.acccccccccccca.',
  '.adcdcdccdcdcda.',
  'aeeeeeffffeeeeea',
  'aeeeffffffffeeea',
  'aeefggffffggfeea',
  'aeeffgfffffgfeea',
  'aeefggffffggfeea',
  'aeehfffiifffheea',
  '.aeeffffffffeea.',
  'aeaeffffffffeaea',
  'aeaeffffffffeaea',
  '.aaeejjjjjjeeaa.',
  '..aaaaaaaaaaaa..',
  '..aiia....aiia..',
]

// 한 줄에서 같은 색이 이어진 칸은 사각형 하나로 그린다 (도트 사이 틈이 보이지 않게)
const RUNS = ROWS.flatMap((row, y) => {
  const runs = []
  for (let x = 0; x < row.length; ) {
    const ch = row[x]
    let end = x + 1
    while (end < row.length && row[end] === ch) end++
    if (ch !== '.') runs.push({ x, y, w: end - x, color: PALETTE[ch] })
    x = end
  }
  return runs
})

/** @param {number} props.pixel 도트 하나 크기 */
export default function DesignPeng({ pixel, style }) {
  return (
    <Svg width={DESIGN_PENG_WIDTH * pixel} height={DESIGN_PENG_HEIGHT * pixel} viewBox={`0 0 ${DESIGN_PENG_WIDTH} ${DESIGN_PENG_HEIGHT}`} style={style}>
      {RUNS.map((r) => (
        <Rect key={`${r.x},${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.color} shapeRendering="crispEdges" />
      ))}
    </Svg>
  )
}
