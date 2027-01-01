import { Pressable, StyleSheet, View } from 'react-native'
import { MAX_QUANTITY } from '../../api/shop.js'
import { Text } from '../../components/AppText.js'
import CoinIcon from '../../components/CoinIcon.js'
import { colors } from '../../theme/colors.js'
import { SNACK_FEEDS_PER_DAY } from '../../utils/petGrowth.js'

export const SNACK_LIMIT_NOTE = `하루 ${SNACK_FEEDS_PER_DAY}개까지 먹일 수 있어요. 남은 간식은 사라지지 않아요`

export const coinText = (n) => n.toLocaleString('ko-KR')

export function Price({ price, size = 13 }) {
  if (price === 0) return <Text style={[styles.price, { fontSize: size }]}>무료</Text>
  return (
    <View style={styles.priceRow}>
      <CoinIcon size={size - 1} />
      <Text style={[styles.price, { fontSize: size }]}>{coinText(price)}</Text>
    </View>
  )
}

/** 개수 고르기 (1 ~ MAX_QUANTITY) */
export function Stepper({ value, onChange, disabled }) {
  const button = (label, next, name) => {
    const off = disabled || next < 1 || next > MAX_QUANTITY
    return (
      <Pressable onPress={() => onChange(next)} disabled={off} hitSlop={6} style={[styles.step, off && styles.stepOff]} accessibilityRole="button" accessibilityLabel={name}>
        <Text style={styles.stepText}>{label}</Text>
      </Pressable>
    )
  }
  return (
    <View style={styles.stepper}>
      {button('−', value - 1, '개수 줄이기')}
      <Text style={styles.count}>{value}</Text>
      {button('+', value + 1, '개수 늘리기')}
    </View>
  )
}

const styles = StyleSheet.create({
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  price: { fontSize: 13, color: colors.text2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  step: { width: 28, height: 28, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  stepOff: { opacity: 0.35 },
  stepText: { fontSize: 16, lineHeight: 18, color: colors.text },
  count: { minWidth: 26, textAlign: 'center', fontSize: 14, color: colors.text },
})
