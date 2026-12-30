import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Ellipse, Path } from 'react-native-svg'
import { hasServer } from '../../api/client.js'
import { fetchHome } from '../../api/home.js'
import { DEFAULT_COUPLE } from '../../auth/startStep.js'
import { Text } from '../../components/AppText.js'
import { PixelCharacter, PixelPet } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { ddayCount } from '../../utils/dday.js'
import { useHardwareBack } from '../../utils/useHardwareBack.js'
import { useReduceMotion } from '../../utils/useReduceMotion.js'
import { useWave } from '../../utils/useWave.js'
import AuthButton from '../auth/AuthButton.js'

// 연결 완료. 크기와 간격은 디자인 "완전 최종 · 연결 완료"(390×844) 값이다.
// 두 사람이 먼저 보이고, 잠시 뒤 알이 별과 함께 통통 튀며 나타난다. 어떤 펫인지는 알이 깨어날 때까지 알려 주지 않는다.

const LOAD_WAIT_MS = 2500 // 두 사람을 이보다 늦게 받으면 기본 캐릭터로 보여 준다
const EGG_DELAY_MS = 600
const EGG_POP_MS = 700

const SCALE = 5
// 그림에서 실제로 칠해진 부분 (도트 좌표). 자리를 이 크기로 잡아야 발이 바닥선에 맞는다
const CHARACTER = { x: 4, y: 5, w: 17, h: 27 }
const EGG = { x: 3, y: 6, w: 12, h: 14 }
const slot = ({ w, h }) => ({ width: w * SCALE, height: h * SCALE })
const shift = ({ x, y }) => ({ position: 'absolute', left: -x * SCALE, top: -y * SCALE })

const GROUND = { width: 320, height: 44 } // 바닥 타원

// 배경 반짝이. 위치는 디자인 화면 기준이고, 폰 크기에 맞춰 옮긴다
const DESIGN = { width: 390, height: 844 }
const TWINKLES = [
  { x: 40, y: 120, size: 8, color: colors.heart, delay: 0 },
  { x: 330, y: 140, size: 7, color: colors.primary, delay: 300 },
  { x: 80, y: 260, size: 6, color: colors.coin, delay: 600 },
  { x: 300, y: 300, size: 8, color: colors.primaryLine, delay: 200 },
  { x: 60, y: 400, size: 7, color: colors.primary, delay: 900 },
  { x: 320, y: 420, size: 6, color: colors.heart, delay: 500 },
  { x: 190, y: 90, size: 6, color: colors.coin, delay: 1100 },
]

const STAR = 'M5 0L6 4L10 5L6 6L5 10L4 6L0 5L4 4Z'
// 알이 나타날 때 터지는 별. 알 가운데에서 이만큼 날아간다
const BURST = [
  { x: -48, y: -22, size: 14, color: colors.coin },
  { x: 48, y: -22, size: 14, color: colors.coin },
  { x: -26, y: -54, size: 12, color: colors.heart },
  { x: 26, y: -54, size: 12, color: colors.heart },
  { x: 0, y: -66, size: 16, color: colors.primary },
]

const FALLBACK = {
  me: { name: null, character: DEFAULT_COUPLE.me },
  partner: { name: null, character: DEFAULT_COUPLE.partner },
  startedOn: undefined,
}

// 나와 다른 쪽 기본 캐릭터
const oppositeOf = ({ character }) => (character.parts.body === 'MALE' ? DEFAULT_COUPLE.me : DEFAULT_COUPLE.partner)

/**
 * 두 사람의 이름·모습과 사귄 날. 서버가 없으면 방금 정한 사귄 날만 쓴다.
 * 캐릭터를 아직 안 만든 사람은 이름이 없고 서버가 모두 같은 모습으로 주므로, 둘이 달라 보이게 기본 캐릭터를 세운다.
 */
async function loadCouple(startDate) {
  if (!hasServer) return { ...FALLBACK, startedOn: startDate ?? null }
  const { me, partner, startedOn } = await fetchHome()
  if (!me.name && !partner.name) return { ...FALLBACK, startedOn }
  return {
    me: me.name ? me : { ...me, character: oppositeOf(partner) },
    partner: partner.name ? partner : { ...partner, character: oppositeOf(me) },
    startedOn,
  }
}

function Twinkle({ x, y, size, color, delay, run }) {
  const { width, height } = useWindowDimensions()
  const wave = useWave(1600, run, delay)
  const place = { left: (x * width) / DESIGN.width, top: (y * height) / DESIGN.height, width: size, height: size }
  return <Animated.View style={[styles.twinkle, place, { backgroundColor: color, opacity: wave.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }]} />
}

function BurstStar({ x, y, size, color, pop }) {
  const move = (to) => pop.interpolate({ inputRange: [0, 1], outputRange: [0, to] })
  return (
    <Animated.View
      style={[
        styles.star,
        { width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 },
        {
          opacity: pop.interpolate({ inputRange: [0, 0.15, 0.6, 1], outputRange: [0, 1, 1, 0] }),
          transform: [{ translateX: move(x) }, { translateY: move(y) }],
        },
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 10 10">
        <Path d={STAR} fill={color} />
      </Svg>
    </Animated.View>
  )
}

function Character({ person, label }) {
  return (
    <View style={slot(CHARACTER)} accessible accessibilityRole="image" accessibilityLabel={person?.name ?? label}>
      {person && <PixelCharacter parts={person.character.parts} colors={person.character.colors} scale={SCALE} style={shift(CHARACTER)} />}
    </View>
  )
}

/** 사귄 날 한 줄. undefined면 불러오지 못한 것이라 아무 말도 하지 않는다 */
function ddayText(startedOn) {
  if (startedOn === undefined) return ''
  return startedOn ? `우리 D+${ddayCount(startedOn)}` : '사귄 날은 홈에서 정할 수 있어요'
}

/**
 * @param {boolean} props.hasCharacter 내 캐릭터가 이미 있는지. 짝꿍이 탈퇴해서 다시 연결한 사람은 있다
 * @param {string|null} [props.startDate] 방금 정한 사귄 날 (서버가 없을 때만 쓴다). 나중에 정하면 null
 * @param {() => void} props.onDone 캐릭터 만들기로, 캐릭터가 있으면 홈으로
 */
export default function ConnectedScreen({ hasCharacter, startDate, onDone }) {
  const insets = useSafeAreaInsets()
  const reduce = useReduceMotion()
  const [couple, setCouple] = useState(null) // 아직 받는 중이면 null
  const pop = useRef(new Animated.Value(0)).current // 알이 나타나는 정도 0 → 1
  const bob = useWave(1800, !reduce)

  // 이미 연결돼서 돌아갈 곳이 없다
  useHardwareBack(onDone)

  useEffect(() => {
    // 먼저 정해진 쪽만 쓴다. 기본 캐릭터가 나온 뒤에 갑자기 바뀌지 않게 한다
    const show = (next) => setCouple((prev) => prev ?? next)
    const timer = setTimeout(() => show(FALLBACK), LOAD_WAIT_MS)
    loadCouple(startDate)
      .then(show)
      .catch(() => show(FALLBACK))
    return () => clearTimeout(timer)
    // 화면에 들어올 때 한 번만 받는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ready = couple != null
  useEffect(() => {
    if (!ready) return undefined
    if (reduce) {
      pop.setValue(1)
      return undefined
    }
    const animation = Animated.timing(pop, { toValue: 1, duration: EGG_POP_MS, delay: EGG_DELAY_MS, easing: Easing.out(Easing.ease), useNativeDriver: true })
    animation.start()
    return () => animation.stop()
  }, [pop, ready, reduce])

  const { me, partner } = couple ?? {}
  const named = Boolean(me?.name && partner?.name)
  const appear = pop.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0, 1] })

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {TWINKLES.map((t) => (
          <Twinkle key={`${t.x}-${t.y}`} run={!reduce} {...t} />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} alwaysBounceVertical={false}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>연결 완료</Text>
        </View>

        {/* 이름을 받기 전에는 자리만 비워 둔다 */}
        <View
          style={[styles.title, !ready && styles.hidden]}
          accessible={ready}
          accessibilityRole="header"
          accessibilityLabel={named ? `${me.name} ♥ ${partner.name} 방이 연결됐어요!` : '우리 방이 연결됐어요!'}
        >
          {/* 두 이름이 한 줄에 안 들어가면 ♥ 뒤에서 줄이 바뀐다 */}
          <View style={styles.names}>
            {named ? (
              <>
                <Text style={styles.titleText} maxFontSizeMultiplier={1.2}>{`${me.name} ♥`}</Text>
                <Text style={styles.titleText} maxFontSizeMultiplier={1.2}>{partner.name}</Text>
              </>
            ) : (
              <Text style={styles.titleText} maxFontSizeMultiplier={1.2}>
                우리 방이
              </Text>
            )}
          </View>
          <Text style={styles.titleText} maxFontSizeMultiplier={1.2}>
            {named ? '방이 연결됐어요!' : '연결됐어요!'}
          </Text>
        </View>

        <Animated.View style={{ opacity: appear }}>
          <Text style={styles.desc}>{'우리 알이 생겼어요!\n같이 돌보면 알이 깨어나요'}</Text>
        </Animated.View>

        <View style={styles.stage}>
          <View style={styles.ground} pointerEvents="none">
            <Svg width={GROUND.width} height={GROUND.height}>
              <Ellipse cx={GROUND.width / 2} cy={GROUND.height / 2} rx={GROUND.width / 2} ry={GROUND.height / 2} fill={colors.primaryLine} />
            </Svg>
          </View>
          <Character person={me} label="내 캐릭터" />
          <View style={[slot(EGG), styles.egg]}>
            <Animated.View
              style={[
                slot(EGG),
                styles.eggPop,
                {
                  opacity: pop.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 1, 1] }),
                  transform: [{ scale: pop.interpolate({ inputRange: [0, 0.45, 0.75, 1], outputRange: [0.4, 1.2, 0.93, 1] }) }],
                },
              ]}
              accessible
              accessibilityRole="image"
              accessibilityLabel="펫 알"
            >
              <Animated.View style={{ transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }}>
                <PixelPet pet="PENG" level={1} scale={SCALE} style={shift(EGG)} />
              </Animated.View>
            </Animated.View>
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              {BURST.map((s) => (
                <BurstStar key={`${s.x}`} pop={pop} {...s} />
              ))}
            </View>
          </View>
          <Character person={partner} label="짝꿍 캐릭터" />
        </View>

        <Text style={styles.dday}>{ready ? ddayText(couple.startedOn) : ''}</Text>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 18 + insets.bottom }]}>
        <AuthButton label={hasCharacter ? '우리 방으로 가기' : '캐릭터 만들기'} onPress={onDone} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primarySoft },
  twinkle: { position: 'absolute' },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 16 },
  badge: { minHeight: 28, paddingHorizontal: 12, borderRadius: 14, justifyContent: 'center', backgroundColor: colors.white },
  badgeText: { fontSize: 12, color: colors.primaryText },
  title: { marginTop: 16, alignItems: 'center' },
  hidden: { opacity: 0 },
  names: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 8 },
  titleText: { fontSize: 26, lineHeight: 35, color: colors.text, textAlign: 'center' },
  desc: { marginTop: 10, fontSize: 15, lineHeight: 24, color: colors.text2, textAlign: 'center' },
  stage: { marginTop: 46, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 14 },
  // 타원이 캐릭터 줄보다 넓어서, 양옆으로 똑같이 넓힌 상자 안에서 가운데 정렬한다
  ground: { position: 'absolute', left: -GROUND.width / 2, right: -GROUND.width / 2, bottom: -10, alignItems: 'center' },
  egg: { marginBottom: 6 },
  eggPop: { transformOrigin: '50% 100%' },
  star: { position: 'absolute', left: '50%', top: '50%' },
  dday: { marginTop: 30, minHeight: 22, fontSize: 15, lineHeight: 22, color: colors.primaryText, textAlign: 'center' },
  footer: { paddingTop: 12, paddingHorizontal: 24 },
})
