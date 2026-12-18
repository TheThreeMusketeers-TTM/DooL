import { View } from 'react-native'
import { colors } from '../theme/colors.js'

// 동그란 코인 표시 (상단바 · 상점 가격)
export default function CoinIcon({ size = 14 }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.coin,
        borderBottomWidth: Math.max(1, Math.round(size / 7)),
        borderBottomColor: colors.coinShadow,
      }}
    />
  )
}
