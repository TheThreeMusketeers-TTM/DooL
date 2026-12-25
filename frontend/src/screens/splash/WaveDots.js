import { Animated, StyleSheet, View } from 'react-native'
import { useReduceMotion } from '../../utils/useReduceMotion.js'
import { useWave } from '../../utils/useWave.js'

const DELAYS_MS = [0, 250, 500]

function Dot({ run, delay, color }) {
  const wave = useWave(1400, run, delay)
  return <Animated.View style={[styles.dot, { backgroundColor: color, opacity: wave.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }]} />
}

/** 차례로 밝아지는 점 3개. 기다리는 중이라는 표시 */
export default function WaveDots({ color }) {
  const run = !useReduceMotion()
  return (
    <View style={styles.row}>
      {DELAYS_MS.map((delay) => (
        <Dot key={delay} run={run} delay={delay} color={color} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
})
