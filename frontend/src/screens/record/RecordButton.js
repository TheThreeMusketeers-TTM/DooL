import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

const SIZE = 84
const RADIUS = 38
const LENGTH = 2 * Math.PI * RADIUS

/**
 * 가운데 둥근 버튼. 녹화 시작 → 멈추기 → 올리기로 바뀐다.
 * @param {'READY'|'RECORDING'|'DONE'} props.mode
 * @param {number} props.ratio 둘레가 찬 만큼 0~1
 * @param {string} props.label 화면을 읽어 주는 글. DONE이면 버튼 안에도 보인다
 * @param {boolean} [props.busy] 올리는 중
 */
export default function RecordButton({ mode, ratio, label, disabled, busy, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={label.replace('\n', ' ')}
      accessibilityState={{ disabled: Boolean(disabled || busy), busy: Boolean(busy) }}
      style={({ pressed }) => [styles.button, disabled && styles.off, pressed && styles.pressed]}
    >
      <Svg width={SIZE} height={SIZE} style={styles.ring}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke={colors.white} strokeWidth={4} />
        {ratio > 0 && (
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke={colors.heart} strokeWidth={4} strokeDasharray={[LENGTH * ratio, LENGTH]} />
        )}
      </Svg>
      <View style={[styles.inner, mode === 'RECORDING' && styles.stop]}>
        {busy && <ActivityIndicator color={colors.text} />}
        {mode === 'DONE' && !busy && (
          <Text style={styles.text} maxFontSizeMultiplier={1.1}>
            {label}
          </Text>
        )}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
  inner: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.heart },
  stop: { width: 30, height: 30, borderRadius: 7 },
  text: { fontSize: 13, lineHeight: 18, color: colors.text, textAlign: 'center' },
  off: { opacity: 0.35 },
  pressed: { opacity: 0.8 },
})
