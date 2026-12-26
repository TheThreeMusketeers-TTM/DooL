import Svg, { Path } from 'react-native-svg'

/** 기록 탭의 작은 하트 */
export default function Heart({ size, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 20.6s-7.6-4.6-9.7-9.4C.8 7.8 3 4.2 6.6 4.2c2.2 0 3.7 1.2 4.6 2.7.9-1.5 2.4-2.7 4.6-2.7 3.6 0 5.8 3.6 4.3 7C18.4 15.8 12 20.6 12 20.6z"
        fill={color}
      />
    </Svg>
  )
}
