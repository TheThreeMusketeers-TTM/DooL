import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, StyleSheet, View } from 'react-native'
import { DAILY_POKES } from '../../api/qna.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { useReduceMotion } from '../../utils/useReduceMotion.js'
import CouplePet from './CouplePet.js'

const CIRCLE = 38
const PET_SIZE = CIRCLE * 0.66
const SENT_MS = 1500 // 보낸 뒤 "콕 찔렀어요!"가 보이는 시간

/**
 * 콕 찌르기 한 줄. 카드 전체가 버튼이다. 하루 3번까지이고 한국 시간 0시에 다시 찬다.
 * @param {{ kind: string|null, level: number, accessory: string|null }|null} props.pet 우리 펫. 아직 못 받았으면 null (알을 보여 준다)
 * @param {number|null} props.remaining 오늘 더 찌를 수 있는 수. 못 받았으면 null (누르면 서버가 확인한다)
 * @param {() => Promise<{ sent: boolean, error?: string }>} props.onPoke 찌른다. 실패하면 안내할 말(error)을 돌려준다
 */
export default function PokeCard({ partnerName, pet, remaining, onPoke }) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const [sentCount, setSentCount] = useState(0) // 0이 아니면 방금 보내서 "콕 찔렀어요!"가 떠 있다
  const reduceMotion = useReduceMotion()
  const shake = useRef(new Animated.Value(0)).current // -1 왼쪽 ~ 1 오른쪽
  const pop = useRef(new Animated.Value(1)).current
  const over = remaining === 0

  useEffect(() => {
    if (!sentCount) return
    const timer = setTimeout(() => setSentCount(0), SENT_MS)
    return () => clearTimeout(timer)
  }, [sentCount])

  const play = () => {
    if (reduceMotion) return
    const move = (value, toValue, duration) => Animated.timing(value, { toValue, duration, useNativeDriver: true })
    Animated.parallel([
      Animated.sequence([move(shake, -1, 60), move(shake, 1, 90), move(shake, -0.7, 90), move(shake, 0.5, 80), move(shake, 0, 80)]),
      Animated.sequence([move(pop, 1.35, 130), move(pop, 1, 200)]),
    ]).start()
  }

  const press = async () => {
    if (sending || over) return
    setSending(true)
    setError(null)
    play()
    const result = await onPoke()
    if (result.sent) setSentCount((n) => n + 1)
    setError(result.error ?? null)
    setSending(false)
  }

  const title = sentCount ? '콕 찔렀어요!' : `${partnerName}한테 콕 찌르기`
  let left = `${remaining}번 남음`
  if (remaining === null) left = `하루 ${DAILY_POKES}번`
  else if (over) left = '오늘은 다 썼어요'
  const move = {
    transform: [
      { translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-4, 4] }) },
      { rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: ['-10deg', '10deg'] }) },
    ],
  }

  return (
    <Pressable
      onPress={press}
      disabled={over || sending}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${error ?? left}`}
      accessibilityState={{ disabled: over, busy: sending }}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.pet, over && styles.petOver]}>
        <Animated.View style={[move, over && styles.faded]}>
          <CouplePet pet={pet} box={CIRCLE} size={PET_SIZE} />
        </Animated.View>
        <Animated.View style={[styles.bubble, over && styles.bubbleOver, { transform: [{ scale: pop }] }]}>
          <Text style={[styles.bubbleText, over && styles.bubbleTextOver]} maxFontSizeMultiplier={1}>
            콕!
          </Text>
        </Animated.View>
      </View>
      <Text style={[styles.title, over && !sentCount && styles.titleOver, error && styles.error]} accessibilityLiveRegion="polite">
        {error ?? title}
      </Text>
      {!error && <Text style={styles.left}>{left}</Text>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8, paddingLeft: 10, paddingRight: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.primaryLine },
  title: { flex: 1, fontSize: 14, lineHeight: 19, color: colors.text },
  titleOver: { color: colors.muted },
  error: { fontSize: 12, color: colors.danger },
  left: { fontSize: 11, lineHeight: 16, color: colors.muted },
  pet: { width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, backgroundColor: colors.primarySoft },
  petOver: { backgroundColor: colors.lineSoft },
  faded: { opacity: 0.5 },
  bubble: {
    position: 'absolute',
    top: -6,
    right: -8,
    height: 18,
    justifyContent: 'center',
    paddingHorizontal: 5,
    borderRadius: 9,
    borderBottomLeftRadius: 3,
    backgroundColor: colors.primaryText,
  },
  bubbleOver: { backgroundColor: colors.line },
  bubbleText: { fontSize: 10, lineHeight: 13, color: colors.white },
  bubbleTextOver: { color: colors.muted },
  pressed: { opacity: 0.8 },
})
