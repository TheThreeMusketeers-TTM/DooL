import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Ellipse } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { PixelCharacter, PixelPet } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { useReduceMotion } from '../../utils/useReduceMotion.js'

// 앱을 켜면 처음 보이는 화면. 크기와 간격은 디자인 "완전 최종 · 스플래시"(390×844) 값이다.

const LOGO = require('../../../assets/logo.png')
const LOGO_HEIGHT = 40
const LOGO_WIDTH = Math.round((LOGO_HEIGHT * 1100) / 274) // logo.png 1100×274

const SCALE = 4
// 그림에서 실제로 칠해진 부분 (도트 좌표). 자리를 이 크기로 잡아야 발이 바닥선에, 간격이 디자인에 맞는다
const CHARACTER = { x: 4, y: 5, w: 17, h: 27 }
const EGG = { x: 3, y: 6, w: 12, h: 14 }
const slot = ({ w, h }) => ({ width: w * SCALE, height: h * SCALE })
const shift = ({ x, y }) => ({ position: 'absolute', left: -x * SCALE, top: -y * SCALE })

const GROUND = { width: 300, height: 44 } // 바닥 타원

const DOT_DELAYS_MS = [0, 250, 500]
const easeInOut = Easing.inOut(Easing.ease)

/** 0 → 1 → 0을 되풀이하는 값. run이 false면 0에 멈춰 있다 */
function useWave(duration, run, delay = 0) {
  const value = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (!run) {
      value.setValue(0)
      return undefined
    }
    const half = (toValue) => Animated.timing(value, { toValue, duration: duration / 2, easing: easeInOut, useNativeDriver: true })
    const loop = Animated.loop(Animated.sequence([half(1), half(0)]))
    const timer = setTimeout(() => loop.start(), delay)
    return () => {
      clearTimeout(timer)
      loop.stop()
    }
  }, [value, duration, run, delay])
  return value
}

function Character({ look, label }) {
  return (
    <View style={slot(CHARACTER)} accessible accessibilityRole="image" accessibilityLabel={label}>
      {look && <PixelCharacter parts={look.parts} colors={look.colors} scale={SCALE} style={shift(CHARACTER)} />}
    </View>
  )
}

function Dot({ run, delay }) {
  const wave = useWave(1400, run, delay)
  return <Animated.View style={[styles.dot, { opacity: wave.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }]} />
}

/**
 * @param {{ me: object, partner: object }|null} props.couple 두 사람의 { parts, colors }. 아직 모르면 null (자리만 비워 둔다)
 * @param {string|null} props.error 안내 문구. 있으면 점 대신 안내와 다시 시도 버튼을 보여 준다
 * @param {() => void} props.onRetry
 * @param {() => void} props.onShown 로고가 뜨고 두 캐릭터가 정해져서 장면이 다 보일 때 한 번 부른다
 * @param {() => void} [props.onPress] 화면을 눌렀을 때 (개발 확인용으로 멈춰 있을 때만 쓴다)
 */
export default function SplashScreen({ couple, error, onRetry, onShown, onPress }) {
  const insets = useSafeAreaInsets()
  const moving = !useReduceMotion()
  const bob = useWave(1800, moving)
  const [logoReady, setLogoReady] = useState(false)

  const visible = logoReady && Boolean(couple)
  useEffect(() => {
    if (visible) onShown()
    // 보이기 시작한 순간에만 알린다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  return (
    <Pressable style={styles.screen} onPress={onPress} disabled={!onPress} accessible={false}>
      <View style={styles.center}>
        <Image source={LOGO} style={styles.logo} resizeMode="contain" accessibilityLabel="DooL" onLoadEnd={() => setLogoReady(true)} />
        <View style={styles.stage}>
          <View style={styles.ground} pointerEvents="none">
            <Svg width={GROUND.width} height={GROUND.height}>
              <Ellipse cx={GROUND.width / 2} cy={GROUND.height / 2} rx={GROUND.width / 2} ry={GROUND.height / 2} fill={colors.primaryLine} />
            </Svg>
          </View>
          <Character look={couple?.me} label="내 캐릭터" />
          <Animated.View
            style={[slot(EGG), styles.egg, { transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }]}
            accessible
            accessibilityRole="image"
            accessibilityLabel="펫 알"
          >
            <PixelPet pet="PENG" level={1} scale={SCALE} style={shift(EGG)} />
          </Animated.View>
          <Character look={couple?.partner} label="짝꿍 캐릭터" />
        </View>
      </View>

      {error ? (
        <View style={[styles.bottom, styles.errorBox, { bottom: 32 + insets.bottom }]}>
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
          <Pressable onPress={onRetry} style={({ pressed }) => [styles.retry, pressed && styles.pressed]} accessibilityRole="button">
            <Text style={styles.retryText}>다시 시도</Text>
          </Pressable>
        </View>
      ) : (
        <View style={[styles.bottom, styles.dots]} accessible accessibilityLabel="불러오는 중">
          {DOT_DELAYS_MS.map((delay) => (
            <Dot key={delay} run={moving} delay={delay} />
          ))}
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primarySoft },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 40 },
  logo: { width: LOGO_WIDTH, height: LOGO_HEIGHT },
  stage: { marginTop: 64, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 14 },
  // 타원이 캐릭터 줄보다 넓어서, 양옆으로 똑같이 넓힌 상자 안에서 가운데 정렬한다
  ground: { position: 'absolute', left: -GROUND.width / 2, right: -GROUND.width / 2, bottom: -10, alignItems: 'center' },
  egg: { marginBottom: 4 },
  bottom: { position: 'absolute', left: 0, right: 0 },
  dots: { bottom: 46, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.primary },
  errorBox: { alignItems: 'center', paddingHorizontal: 24, gap: 14 },
  error: { textAlign: 'center', fontSize: 13, lineHeight: 20, color: colors.text2 },
  retry: { height: 44, paddingHorizontal: 24, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text },
  retryText: { fontSize: 14, color: colors.white },
  pressed: { opacity: 0.8 },
})
