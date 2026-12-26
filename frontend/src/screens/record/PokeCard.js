import { useState } from 'react'
import { Animated, Pressable, StyleSheet, View } from 'react-native'
import { DAILY_POKES } from '../../api/qna.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { useReduceMotion } from '../../utils/useReduceMotion.js'
import { useWave } from '../../utils/useWave.js'
import DesignPeng from '../auth/DesignPeng.js'
import { withObject } from './questionText.js'

/**
 * 콕 찌르기. 하루 3번까지이고 한국 시간 0시에 다시 찬다.
 * @param {number|null} props.remaining 오늘 더 찌를 수 있는 수. 못 받았으면 null (누르면 서버가 확인한다)
 * @param {() => Promise<string|null>} props.onPoke 찌른다. 실패하면 안내할 말을 돌려준다
 */
export default function PokeCard({ partnerName, remaining, onPoke }) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const sent = remaining === null ? 0 : DAILY_POKES - remaining
  const over = remaining === 0
  const poked = sent > 0 && !over
  const shake = useWave(450, !useReduceMotion() && poked)

  const press = async () => {
    if (sending || over) return
    setSending(true)
    setError(null)
    setError(await onPoke())
    setSending(false)
  }

  let desc = `오늘 ${remaining}번 남았어요`
  if (remaining === null) desc = `하루 ${DAILY_POKES}번까지 찌를 수 있어요`
  else if (over) desc = '오늘은 여기까지! 내일 또 찔러요'
  const move = {
    transform: [
      { translateX: shake.interpolate({ inputRange: [0, 1], outputRange: [-4, 3] }) },
      { rotate: shake.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '6deg'] }) },
    ],
  }

  return (
    <View style={styles.card}>
      <View style={styles.body}>
        <Text style={styles.title}>{sent > 0 ? `펭펭이 ${withObject(partnerName)} 콕 찔렀어요` : `${partnerName}한테 콕 찌르기`}</Text>
        <Text style={[styles.desc, error && styles.error]} accessibilityLiveRegion="polite">
          {error ?? desc}
        </Text>
      </View>
      <Pressable
        onPress={press}
        disabled={over || sending}
        accessibilityRole="button"
        accessibilityLabel={over ? '오늘은 다 찔렀어요' : `${partnerName} 콕 찌르기`}
        accessibilityState={{ disabled: over, busy: sending }}
        style={({ pressed }) => [styles.button, over && styles.buttonOver, pressed && styles.pressed]}
      >
        <Animated.View style={poked && move}>
          <DesignPeng pixel={2.4} style={over && styles.pengOver} />
        </Animated.View>
        <Text style={styles.buttonText} maxFontSizeMultiplier={1}>
          {over ? '내일 또' : poked ? '한 번 더' : '콕'}
        </Text>
        {poked && (
          <View style={styles.bubble}>
            <Text style={styles.bubbleText} maxFontSizeMultiplier={1}>
              콕!
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 18, paddingBottom: 14, borderTopWidth: 1, borderTopColor: colors.line },
  body: { flex: 1 },
  title: { fontSize: 15, lineHeight: 21, color: colors.text },
  desc: { marginTop: 3, fontSize: 12, lineHeight: 18, color: colors.muted },
  error: { color: colors.danger },
  button: { width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center', gap: 1, backgroundColor: colors.primarySoft },
  buttonOver: { backgroundColor: colors.lineSoft },
  pengOver: { opacity: 0.5 },
  buttonText: { fontSize: 11, color: colors.primaryText },
  bubble: {
    position: 'absolute',
    top: -12,
    right: -8,
    height: 24,
    justifyContent: 'center',
    paddingHorizontal: 9,
    borderRadius: 12,
    borderBottomLeftRadius: 4,
    backgroundColor: colors.primaryText,
  },
  bubbleText: { fontSize: 12, color: colors.white },
  pressed: { opacity: 0.8 },
})
