import Svg, { Path } from 'react-native-svg'

/** 기록 탭의 작은 하트. 좌우가 똑같다 (가운데 줄 x 12) */
export default function Heart({ size, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 20.6S4.4 16 2.3 11.2C.8 7.8 3 4.2 6.6 4.2c2.4 0 4.2 1.2 5.4 2.9 1.2-1.7 3-2.9 5.4-2.9 3.6 0 5.8 3.6 4.3 7C19.6 16 12 20.6 12 20.6z"
        fill={color}
      />
    </Svg>
  )
}
