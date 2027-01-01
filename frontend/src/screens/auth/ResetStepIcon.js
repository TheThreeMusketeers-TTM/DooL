import { StyleSheet, View } from 'react-native'
import Svg, { Rect } from 'react-native-svg'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors } from '../../theme/colors.js'

// 비밀번호 찾기 화면 제목 위의 동그라미 아이콘. 편지는 공용 도트 아이콘을 쓰고, 공용에 없는 자물쇠와 방패만 여기서 그린다.
// rows의 글자 하나가 도트 하나, '.'은 투명. 색은 공용 편지 아이콘과 같다

const DOT = 2 // 도트 한 칸(dp)
const MAIL_COLS = 14

const DRAWN = {
  lock: {
    rows: [
      '...oooooo...',
      '..oFFFFFFo..',
      '..oFooooFo..',
      '..oFo..oFo..',
      '..oFo..oFo..',
      'oooooooooooo',
      'owwwwwwwwwwo',
      'owwwwrrwwwwo',
      'owwwwrrwwwwo',
      'owwwwrrwwwwo',
      'owwwwwwwwwwo',
      'osssssssssso',
      'oooooooooooo',
    ],
    pal: { o: '#5E559F', F: '#9488CC', w: '#FFFFFF', s: '#E4E0F5', r: '#E8789A' },
  },
  shield: {
    rows: [
      '.....oo.....',
      '...oowwoo...',
      'ooowwwwwwooo',
      'owwwwwwwwwso',
      'owwwwwwwFwso',
      'owwwwwwFFwso',
      'owFwwwFFwwso',
      'owFFwFFwwwso',
      '.owFFFwwwso.',
      '.owwFwwwwso.',
      '..owwwwwso..',
      '...oowsoo...',
      '.....oo.....',
    ],
    pal: { o: '#5E559F', F: '#7B72C4', w: '#FFFFFF', s: '#E4E0F5' },
  },
}

function Drawn({ rows, pal }) {
  const cols = rows[0].length
  return (
    <Svg width={cols * DOT} height={rows.length * DOT} viewBox={`0 0 ${cols} ${rows.length}`} shapeRendering="crispEdges">
      {rows.flatMap((row, y) => [...row].map((dot, x) => pal[dot] && <Rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={pal[dot]} />))}
    </Svg>
  )
}

/** @param {'lock'|'mail'|'shield'} props.name */
export default function ResetStepIcon({ name }) {
  return (
    <View style={styles.circle} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {name === 'mail' ? <PixelIcon name="mail" width={MAIL_COLS * DOT} /> : <Drawn {...DRAWN[name]} />}
    </View>
  )
}

const styles = StyleSheet.create({
  circle: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
})
