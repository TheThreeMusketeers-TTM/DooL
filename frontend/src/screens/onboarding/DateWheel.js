import { useEffect, useRef, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

// 위아래로 굴려서 고르는 휠 한 줄. 5칸(작은 폰은 3칸)이 보이고 가운데 칸이 고른 값이다.

export const WHEEL_ROW = 44
const SETTLE_MS = 120 // 손을 뗀 뒤 이만큼 안에 저절로 구르지 않으면 멈춘 것으로 본다

/**
 * @param {string} props.label  화면 읽기용 이름 (년, 월, 일)
 * @param {number} props.rows   보이는 칸 수 (홀수)
 * @param {number[]} props.values 고를 수 있는 값. 다른 휠에 따라 길이가 바뀔 수 있다
 * @param {number} props.value  지금 값. values 안에 있어야 한다
 * @param {(value: number) => string} props.format
 * @param {(value: number) => void} props.onChange 사람이 굴렸을 때만 부른다
 */
export default function DateWheel({ label, rows, values, value, format, onChange, style }) {
  const index = values.indexOf(value)
  const scroll = useRef(null)
  const offset = useRef(index * WHEEL_ROW)
  const rolling = useRef(false) // 사람이 굴리는 중 (손을 뗀 뒤 저절로 구르는 동안 포함)
  const settleTimer = useRef(null)
  const [firstOffset] = useState({ x: 0, y: index * WHEEL_ROW })

  const rowAt = (y) => Math.max(0, Math.min(values.length - 1, Math.round(y / WHEEL_ROW)))
  const report = (row) => values[row] !== value && onChange(values[row])

  // 값이 밖에서 바뀌면(없는 날을 마지막 날로 맞출 때 등) 휠도 그 칸으로 옮긴다
  const align = () => {
    if (!rolling.current) scroll.current?.scrollTo({ y: index * WHEEL_ROW, animated: false })
  }
  useEffect(align, [index])
  useEffect(() => () => clearTimeout(settleTimer.current), [])

  const settle = () => {
    clearTimeout(settleTimer.current)
    if (!rolling.current) return
    rolling.current = false
    const row = rowAt(offset.current)
    report(row)
    // 칸 사이에 멈췄으면 가까운 칸으로 맞춘다
    if (Math.abs(offset.current - row * WHEEL_ROW) > 0.5) scroll.current?.scrollTo({ y: row * WHEEL_ROW, animated: true })
  }
  const settleRef = useRef(settle)
  settleRef.current = settle

  const step = (delta) => {
    const next = values[index + delta]
    if (next !== undefined) onChange(next)
  }

  return (
    <View
      style={[{ height: WHEEL_ROW * rows }, style]}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: format(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <ScrollView
        ref={scroll}
        contentOffset={firstOffset}
        contentContainerStyle={{ paddingVertical: (WHEEL_ROW * (rows - 1)) / 2 }} // 첫 칸과 마지막 칸도 가운데에 올 수 있게
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ROW}
        decelerationRate="fast"
        scrollEventThrottle={16}
        overScrollMode="never"
        onContentSizeChange={align}
        onScrollBeginDrag={() => {
          clearTimeout(settleTimer.current)
          rolling.current = true
        }}
        onScroll={(e) => {
          offset.current = e.nativeEvent.contentOffset.y
          if (rolling.current) report(rowAt(offset.current))
        }}
        onScrollEndDrag={() => {
          settleTimer.current = setTimeout(() => settleRef.current(), SETTLE_MS)
        }}
        onMomentumScrollBegin={() => clearTimeout(settleTimer.current)}
        onMomentumScrollEnd={settle}
      >
        {values.map((v, i) => {
          const distance = Math.abs(i - index)
          return (
            <View key={v} style={styles.row}>
              <Text style={[styles.text, distance === 0 ? styles.on : { opacity: distance === 1 ? 0.6 : 0.25 }]}>{format(v)}</Text>
            </View>
          )
        })}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { height: WHEEL_ROW, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 17, color: colors.muted },
  on: { fontSize: 22, color: colors.primaryText },
})
