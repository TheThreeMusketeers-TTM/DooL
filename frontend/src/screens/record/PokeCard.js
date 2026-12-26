import { useState } from 'react'
import { Animated, Pressable, StyleSheet, View } from 'react-native'
import { DAILY_POKES } from '../../api/qna.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { useReduceMotion } from '../../utils/useReduceMotion.js'
import { useWave } from '../../utils/useWave.js'
import CouplePet from './CouplePet.js'
import { withObject } from './questionText.js'

const CIRCLE = 78
const PET_SIZE = CIRCLE * 0.6

/**
 * 콕 찌르기. 카드 전체가 버튼이다. 하루 3번까지이고 한국 시간 0시에 다시 찬다.
 * @param {{ kind: string|null, level: number, accessory: string|null }|null} props.pet 우리 펫. 아직 못 받았으면 null (알을 보여 준다)
 * @param {number|null} props.remaining 오늘 더 찌를 수 있는 수. 못 받았으면 null (누르면 서버가 확인한다)
 * @param {() => Promise<string|null>} props.onPoke 찌른다. 실패하면 안내할 말을 돌려준다
 */
export default function PokeCard({ partnerName, pet, remaining, onPoke }) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const over = remaining === 0
  const poked = remaining !== null && remaining < DAILY_POKES && !over
  const shake = useWave(450, !useReduceMotion() && poked)

  const press = async () => {
    if (sending || over) return
    setSending(true)
    setError(null)
    setError(await onPoke())
    setSending(false)
  }

  const title = over ? `${withObject(partnerName)} 콕 찔렀어요` : `${partnerName}한테 콕 찌르기`
  let desc = `오늘 ${remaining}번 남았어요`
  if (remaining === null) desc = `하루 ${DAILY_POKES}번까지 찌를 수 있어요`
  else if (over) desc = '오늘은 다 찔렀어요'
  const move = {
    transform: [
      { translateX: shake.interpolate({ inputRange: [0, 1], outputRange: [-4, 3] }) },
      { rotate: shake.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '6deg'] }) },
    ],
  }

  return (
    <Pressable
      onPress={press}
      disabled={over || sending}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${error ?? desc}`}
      accessibilityState={{ disabled: over, busy: sending }}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        <Text style={[styles.desc, error && styles.error]} accessibilityLiveRegion="polite">
          {error ?? desc}
        </Text>
      </View>
      <View style={[styles.pet, over && styles.petOver]}>
        <Animated.View style={[poked && move, over && styles.faded]}>
          <CouplePet pet={pet} box={CIRCLE} size={PET_SIZE} />
        </Animated.View>
        {poked && (
          <View style={styles.bubble}>
            <Text style={styles.bubbleText} maxFontSizeMultiplier={1}>
              콕!
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 18, paddingBottom: 14, borderTopWidth: 1, borderTopColor: colors.line },
  body: { flex: 1 },
  title: { fontSize: 15, lineHeight: 21, color: colors.text },
  desc: { marginTop: 3, fontSize: 12, lineHeight: 18, color: colors.muted },
  error: { color: colors.danger },
  pet: { width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, backgroundColor: colors.primarySoft },
  petOver: { backgroundColor: colors.lineSoft },
  faded: { opacity: 0.5 },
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
