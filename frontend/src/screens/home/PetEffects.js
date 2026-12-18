import { useEffect, useRef } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors } from '../../theme/colors.js'

// 펫을 돌볼 때 펫 주변에 잠깐 나타나는 연출들.
// 모두 처음 그려질 때 한 번 움직이므로, 같은 연출을 다시 보이려면 key를 바꿔서 새로 그린다.

const HEART_MS = 900
const HEART_RISE = 26
const HEARTS = [
  { x: -16, delay: 0, size: 14 },
  { x: 2, delay: 120, size: 18 },
  { x: 18, delay: 240, size: 12 },
]

function useRun(duration, { delay = 0, easing = Easing.out(Easing.quad) } = {}) {
  const value = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const anim = Animated.timing(value, { toValue: 1, duration, delay, easing, useNativeDriver: true })
    anim.start()
    return () => anim.stop()
  }, [value, duration, delay, easing])
  return value
}

function Heart({ x, delay, size }) {
  const t = useRun(HEART_MS, { delay })
  const style = {
    left: x - size / 2,
    opacity: t.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] }),
    transform: [
      { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -HEART_RISE] }) },
      { scale: t.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.6, 1, 1] }) },
    ],
  }
  return (
    <Animated.View style={[styles.abs, styles.bottom, style]}>
      <PixelIcon name="heart" width={size} />
    </Animated.View>
  )
}

/** 쓰다듬기: 펫 머리 위로 하트 세 개가 떠오르며 사라진다 */
export function FloatingHearts() {
  return HEARTS.map((h) => <Heart key={h.x} {...h} />)
}

const COOKIE_MS = 640
const COOKIE = 20

/** 간식: 펫 입 앞의 쿠키가 세 번에 나눠 작아지며 사라진다 (먹는 모션 그림이 생기면 바꾼다) */
export function CookieBite() {
  const t = useRun(COOKIE_MS, { easing: Easing.linear })
  const style = {
    left: -COOKIE / 2,
    opacity: t.interpolate({ inputRange: [0, 0.9, 1], outputRange: [1, 1, 0] }),
    transform: [
      // 한 입씩 뚝뚝 줄어들도록 계단처럼 바꾼다
      { scale: t.interpolate({ inputRange: [0, 0.33, 0.34, 0.66, 0.67, 1], outputRange: [1, 1, 0.72, 0.72, 0.45, 0.45] }) },
    ],
  }
  return (
    <Animated.View style={[styles.abs, styles.bottom, style]}>
      <PixelIcon name="cookie" width={COOKIE} />
    </Animated.View>
  )
}

const BUBBLE_MS = 2200
const BUBBLE_WIDTH = 200

/** 펫 위에 잠깐 뜨는 말풍선 (레벨 업, 하루 쓰다듬기 횟수를 다 썼을 때 등) */
export function PetBubble({ text, lift = 0 }) {
  const t = useRun(BUBBLE_MS, { easing: Easing.linear })
  const style = {
    left: -BUBBLE_WIDTH / 2,
    bottom: lift,
    opacity: t.interpolate({ inputRange: [0, 0.08, 0.85, 1], outputRange: [0, 1, 1, 0] }),
    transform: [{ translateY: t.interpolate({ inputRange: [0, 0.08, 1], outputRange: [6, 0, 0] }) }],
  }
  return (
    <Animated.View style={[styles.abs, styles.bubbleBox, style]} pointerEvents="none">
      <View style={styles.bubble}>
        <Text style={styles.bubbleText}>{text}</Text>
      </View>
      <View style={styles.tail} />
    </Animated.View>
  )
}

/**
 * 펫 몸의 움직임. 간식을 먹으면 통통 튀고, 레벨이 오르면 커졌다 돌아온다.
 * @param {{ type: string, id: number } | null} event 마지막으로 일어난 돌보기 일
 * @returns 펫을 감싼 Animated.View에 줄 style
 */
export function usePetMotion(event) {
  const hop = useRef(new Animated.Value(0)).current
  const grow = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!event) return undefined
    let anim
    if (event.type === 'snack') {
      hop.setValue(0)
      anim = Animated.timing(hop, { toValue: 3, duration: COOKIE_MS, easing: Easing.linear, useNativeDriver: true })
    } else if (event.type === 'levelUp') {
      grow.setValue(0)
      anim = Animated.timing(grow, { toValue: 1, duration: 520, easing: Easing.out(Easing.quad), useNativeDriver: true })
    }
    anim?.start()
    return () => anim?.stop()
  }, [event, hop, grow])

  return {
    transform: [
      // 0→1→2→3 동안 세 번 튄다
      {
        translateY: hop.interpolate({
          inputRange: [0, 0.5, 1, 1.5, 2, 2.5, 3],
          outputRange: [0, -5, 0, -5, 0, -5, 0],
        }),
      },
      { scale: grow.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.18, 1] }) },
    ],
  }
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  bottom: { bottom: 0 },
  bubbleBox: { width: BUBBLE_WIDTH, alignItems: 'center' },
  bubble: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  bubbleText: { fontSize: 12, color: colors.text, textAlign: 'center' },
  tail: {
    width: 8,
    height: 8,
    marginTop: -5,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    transform: [{ rotate: '45deg' }],
  },
})
