import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'
import Svg, { Ellipse, Path } from 'react-native-svg'
import { PixelCharacter, PixelPet } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { useReduceMotion } from '../../utils/useReduceMotion.js'
import DesignPeng, { DESIGN_PENG_HEIGHT, DESIGN_PENG_WIDTH } from './DesignPeng.js'

// 로그인 화면 가운데 장면: 두 캐릭터 사이에서 알이 흔들리다 금이 가고, 별과 함께 작은 펭펭이 나와 큰 펭펭으로 자란다.
// 펭펭이 나올 때의 움직임은 홈에서 펫의 레벨이 오를 때(home/PetEffects.js의 usePetMotion)와 같다.
// 알은 팀 알 그림(PixelPet 레벨1), 펭펭은 디자인 펭펭 그림 하나(DesignPeng.js)를 도트 크기만 달리해서 그린다.
// 카드 안 원·바닥·반짝이·터지는 별 위치는 디자인 "완전 최종 · 로그인"(화면 너비 390) 값이다.
// 한 바퀴를 하나의 값(0→1)으로 돌리고, 각 그림은 아래 시각(ms)대로 그 값을 나눠 쓴다.
// '동작 줄이기'를 켠 폰에서는 멈춘 알만 보여 준다.

const CYCLE_MS = 7000
const WOBBLE_AT = 1200
const CRACK_AT = 1900
const HATCH_AT = 3100 // 작은 펭펭
const GROW_AT = 5000 // 큰 펭펭
const FADE_AT = 6700 // 큰 펭펭이 사라지고, 다음 바퀴의 알이 나타난다
const FADE_MS = CYCLE_MS - FADE_AT
const at = (ms) => (ms / CYCLE_MS) * 100 // 키프레임의 %

// 홈과 같은 값: 0.52초 동안 1.18배로 커졌다 돌아온다
const POP_MS = 520
const POP_SCALE = 1.18

const HOP_MS = 700
const TWINKLE_MS = 1600

// CSS 타이밍 함수. CSS처럼 키프레임 구간마다 따로 적용한다
const LINEAR = (p) => p
const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1)
const EASE_OUT = Easing.bezier(0, 0, 0.58, 1)
const QUAD_OUT = Easing.out(Easing.quad)
const STEPS = 8 // 곡선을 구간마다 이만큼 잘라서 따라간다

const EXP_WIDTH = 120
const EGG_SLOT = { width: 110, height: 84 }

// 캐릭터: 24×32 그림을 3배 → 72×96 자리. 그림의 칠해진 부분(도트 좌표)을 자리 아래 가운데에 맞춘다
const CHARACTER_BOUNDS = { x: 4, y: 4, w: 17, h: 28 }
const CHARACTER_SCALE = 3
const CHARACTER_BOX = { width: 24 * CHARACTER_SCALE, height: 32 * CHARACTER_SCALE }

// 펭펭 도트 크기 (캐릭터 72×96에 맞춘 값). 큰 펭펭 키 57.6 = 캐릭터 키 96의 60%
const SMALL_PIXEL = 2.3 // 36.8×41.4
const BIG_PIXEL = 3.2 // 51.2×57.6
// 알: 팀 알 그림(20×20)을 디자인 비율(큰 펭펭 4.2일 때 알 4)에서 큰 펭펭과 같은 비율로 줄인다
const EGG_SCALE = 4 * (BIG_PIXEL / 4.2) // ≈ 3.05
const EGG_FRAME = 20 * EGG_SCALE
// 팀 그림은 발을 맨 아래 줄, 몸 가운데를 x 8.5 줄에 맞춰 그렸다 (petStages.js). 그래서 틀 바닥 = 캐릭터 발 바닥선
const EGG_CENTER_X = 9 * EGG_SCALE // 몸 가운데 줄(8.5번 도트의 가운데)까지 거리
const EGG_LEFT = EGG_SLOT.width / 2 - EGG_CENTER_X // 알 가운데를 알 자리(= 화면) 가운데에
const EGG_WOBBLE_ORIGIN = `${(EGG_CENTER_X / EGG_FRAME) * 100}% 93%` // 알(6~19줄) 높이의 90% 지점

/** 디자인 펭펭 상자: 그림 전체가 칠해져 있고 발이 맨 아래 줄이라, 상자 바닥 = 바닥선, 상자 가운데 = 화면 가운데 */
function pengBox(pixel) {
  const width = DESIGN_PENG_WIDTH * pixel
  return { width, height: DESIGN_PENG_HEIGHT * pixel, left: (EGG_SLOT.width - width) / 2 }
}

const ME = {
  parts: { body: 'FEMALE', hair: 'LONG', outfit: 'TEE_FEMALE', bottom: 'SKIRT' },
  colors: { hairColor: '#794B36', outfitColor: '#FFFFFF' },
}
const PARTNER = {
  parts: { body: 'MALE', hair: 'SHORT', outfit: 'TEE_MALE', bottom: 'PANTS' },
  colors: { hairColor: '#6E4533', outfitColor: '#FFFFFF' },
}

// 알 가운데 흰 부분을 지나가는 금 (EGG.png 도트 좌표)
const CRACK = [
  [5, 13],
  [6, 12],
  [7, 13],
  [8, 12],
  [9, 13],
  [10, 12],
]

// 반짝이 (4각 별): 디자인 카드(너비 358, 화면 390) 기준 왼쪽·위(px), 크기, 색, 깜빡임 시작 지연(초)
// 카드 너비가 다른 폰에서는 왼쪽 위치만 카드 너비에 비례해서 옮긴다 (오른쪽 별이 카드 밖으로 잘리지 않게)
// 연보라 → primary (primaryLine은 카드 바탕과 거의 같아 안 보인다), 노랑 → coin, 분홍 → heart
const DESIGN_CARD_WIDTH = 358
const SPARKLES = [
  { x: 40, top: 50, size: 14, color: colors.primary, delay: 0 },
  { x: 318, top: 80, size: 12, color: colors.coin, delay: 0.6 },
  { x: 56, top: 250, size: 10, color: colors.coin, delay: 1.1 },
  { x: 300, top: 236, size: 16, color: colors.primary, delay: 0.3 },
  { x: 170, top: 30, size: 10, color: colors.heart, delay: 0.9 },
]
const STAR = 'M5 0L6 4L10 5L6 6L5 10L4 6L0 5L4 4Z'

/**
 * 키프레임 {진행 %: 값}을 interpolate로. 구간마다 easing 곡선을 따른다.
 * unit을 주면 값 뒤에 붙인다 (예: 'deg')
 */
function frames(value, keyframes, easing = LINEAR, unit = '') {
  const points = Object.entries(keyframes)
    .map(([pct, v]) => [Number(pct) / 100, v])
    .sort((a, b) => a[0] - b[0])
  const input = [points[0][0]]
  const output = [points[0][1]]
  for (let i = 1; i < points.length; i++) {
    const [p0, v0] = points[i - 1]
    const [p1, v1] = points[i]
    const steps = easing === LINEAR || v0 === v1 ? 1 : STEPS
    for (let k = 1; k <= steps; k++) {
      const f = k / steps
      input.push(p0 + (p1 - p0) * f)
      output.push(v0 + (v1 - v0) * easing(f))
    }
  }
  return value.interpolate({ inputRange: input, outputRange: unit ? output.map((v) => `${v}${unit}`) : output })
}

/** 펭펭이 나올 때 커졌다 돌아오는 크기 키프레임. 홈에서 레벨이 오를 때와 같은 곡선이다 */
function popAt(ms) {
  const keyframes = { 0: 1, [at(ms)]: 1, 100: 1 }
  for (let k = 1; k <= STEPS; k++) {
    const p = QUAD_OUT(k / STEPS)
    keyframes[at(ms + (POP_MS * k) / STEPS)] = 1 + (POP_SCALE - 1) * (p < 0.4 ? p / 0.4 : (1 - p) / 0.6)
  }
  return keyframes
}

function useLoop(duration, run) {
  const value = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (!run) {
      value.setValue(0)
      return undefined
    }
    const loop = Animated.loop(Animated.timing(value, { toValue: 1, duration, easing: LINEAR, useNativeDriver: true }))
    loop.start()
    return () => loop.stop()
  }, [value, duration, run])
  return value
}

/** 알 (팀 알 그림 20×20 틀을 알 자리 안 바닥에, 가운데를 가운데에) */
function EggFrame({ style, children }) {
  return <Animated.View style={[styles.eggFrame, style]}>{children}</Animated.View>
}

/** 디자인 펭펭 한 단계 (알 자리 안 바닥 가운데, 커질 때 기준점은 발) */
function PengStage({ pixel, style, innerStyle }) {
  return (
    <Animated.View style={[styles.peng, pengBox(pixel), style]}>
      <Animated.View style={innerStyle}>
        <DesignPeng pixel={pixel} />
      </Animated.View>
    </Animated.View>
  )
}

/** 알 자리 안에서 터지는 별 3개: 가운데 위 큰 별, 왼쪽·오른쪽 작은 별 */
function StarBurst({ style }) {
  return (
    <Animated.View style={[styles.slotFill, style]} pointerEvents="none">
      <Svg width={EGG_SLOT.width} height={EGG_SLOT.height} viewBox="0 0 110 84">
        <Path d="M55 6l3 10 10 3-10 3-3 10-3-10-10-3 10-3z" fill={colors.coin} />
        <Path d="M20 30l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill={colors.coin} />
        <Path d="M90 32l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill={colors.coin} />
      </Svg>
    </Animated.View>
  )
}

function CharacterSlot({ who, label }) {
  const left = (CHARACTER_BOX.width - CHARACTER_BOUNDS.w * CHARACTER_SCALE) / 2 - CHARACTER_BOUNDS.x * CHARACTER_SCALE
  const top = CHARACTER_BOX.height - (CHARACTER_BOUNDS.y + CHARACTER_BOUNDS.h) * CHARACTER_SCALE
  return (
    <View style={CHARACTER_BOX} accessible accessibilityRole="image" accessibilityLabel={label}>
      <PixelCharacter parts={who.parts} colors={who.colors} scale={CHARACTER_SCALE} style={{ position: 'absolute', left, top }} />
    </View>
  )
}

function Sparkle({ twinkle, x, cardWidth, top, size, color, delay }) {
  const left = (x * cardWidth) / DESIGN_CARD_WIDTH
  // CSS animation-delay처럼 늦게 시작한 만큼 뒤처진 위치에서 돈다
  const phase = (1 - delay / (TWINKLE_MS / 1000)) % 1
  const opacity = frames(Animated.modulo(Animated.add(twinkle, phase), 1), { 0: 0.2, 50: 1, 100: 0.2 }, EASE_IN_OUT)
  return (
    <Animated.View style={[styles.sparkle, { left, top, opacity }]}>
      <Svg width={size} height={size} viewBox="0 0 10 10">
        <Path d={STAR} fill={color} />
      </Svg>
    </Animated.View>
  )
}

export default function HatchingScene({ style }) {
  const [cardWidth, setCardWidth] = useState(DESIGN_CARD_WIDTH)
  const reduce = useReduceMotion()
  const t = useLoop(CYCLE_MS, !reduce)
  const hop = useLoop(HOP_MS, !reduce)
  const twinkle = useLoop(TWINKLE_MS, !reduce)

  // 알: 바퀴가 시작할 때 스르르 나타나서 흔들리며(기준점 알 아래쪽) 금이 가고, 펭펭이 나오는 순간 사라진다
  const egg = { opacity: frames(t, { 0: 0, [at(FADE_MS)]: 1, [at(HATCH_AT)]: 1, [at(HATCH_AT + 70)]: 0, 100: 0 }) }
  const wobble = (step) => at(WOBBLE_AT + 300 * step)
  const eggWobble = {
    transform: [{ rotate: frames(t, { 0: 0, [wobble(0)]: 0, [wobble(1)]: -8, [wobble(2)]: 8, [wobble(3)]: -6, [wobble(4)]: 6, [wobble(5)]: 0, 100: 0 }, EASE_IN_OUT, 'deg') }],
  }
  const crack = { opacity: frames(t, { 0: 0, [at(CRACK_AT)]: 0, [at(CRACK_AT + 300)]: 1, 100: 1 }) }

  // 별 터지기: 1.4배로 나타나 1.9배로 커지며 사라진다
  const burst = (ms) => ({
    opacity: frames(t, { 0: 0, [at(ms)]: 0, [at(ms + 140)]: 1, [at(ms + 800)]: 0, 100: 0 }, EASE_OUT),
    transform: [{ scale: frames(t, { 0: 0.4, [at(ms)]: 0.4, [at(ms + 140)]: 1.4, [at(ms + 800)]: 1.9, 100: 1.9 }, EASE_OUT) }],
  })

  // 펭펭: 앞 그림이 사라지는 순간 나와서 커졌다 돌아온다
  const stage = (start, end, fade) => ({
    opacity: frames(t, { 0: 0, [at(start)]: 0, [at(start + 70)]: 1, [at(end)]: 1, [at(end + fade)]: 0, 100: 0 }),
    transform: [{ scale: frames(t, popAt(start)) }],
  })
  const small = stage(HATCH_AT, GROW_AT, 70)
  const big = stage(GROW_AT, FADE_AT, FADE_MS)
  const smallHop = { transform: [{ translateY: frames(hop, { 0: 0, 50: -5, 100: 0 }, EASE_IN_OUT) }] }

  // 경험치 바: 줄지 않고 한 바퀴 동안 천천히 차오른다 (5% → 알 끝 15% → … → 92%)
  // 다음 바퀴는 처음(5%)부터. 너비 대신 채움 막대를 왼쪽에서 밀어 넣는다 (네이티브에서 돌게)
  const expShift = (pct) => -(1 - pct / 100) * EXP_WIDTH
  const exp = {
    transform: [
      {
        translateX: reduce
          ? expShift(15)
          : frames(t, { 0: expShift(5), [at(HATCH_AT)]: expShift(15), [at(3700)]: expShift(30), [at(GROW_AT)]: expShift(50), [at(5900)]: expShift(70), [at(FADE_AT)]: expShift(92), 100: expShift(92) }),
      },
    ],
  }

  const egg1 = <PixelPet pet="PENG" level={1} scale={EGG_SCALE} />

  return (
    <View style={[styles.card, style]} onLayout={(e) => setCardWidth(e.nativeEvent.layout.width)}>
      <View style={styles.cardTint} />
      <View style={styles.haloOuter} />
      <View style={styles.haloInner} />
      {!reduce && SPARKLES.map((s, i) => <Sparkle key={i} twinkle={twinkle} cardWidth={cardWidth} {...s} />)}
      <Svg style={styles.ground} width={290} height={46}>
        <Ellipse cx={145} cy={23} rx={145} ry={23} fill={colors.primaryLine} />
      </Svg>

      {/* 나(72) · 알 자리(110) · 짝꿍(72), 사이 4. 자리 너비가 같아서 알 자리가 정가운데, 발은 모두 같은 바닥선 */}
      <View style={styles.stage}>
        <CharacterSlot who={ME} label="나" />
        <View style={styles.eggSlot} accessible accessibilityRole="image" accessibilityLabel="알이 부화해서 펭귄 펫으로 자라요">
          {reduce ? (
            <EggFrame>{egg1}</EggFrame>
          ) : (
            <>
              <EggFrame style={egg}>
                <Animated.View style={[styles.wobbleOrigin, eggWobble]}>
                  {egg1}
                  <Animated.View style={[StyleSheet.absoluteFill, crack]}>
                    {CRACK.map(([x, y]) => (
                      <View key={`${x},${y}`} style={[styles.crackDot, { left: x * EGG_SCALE, top: y * EGG_SCALE }]} />
                    ))}
                  </Animated.View>
                </Animated.View>
              </EggFrame>
              <PengStage pixel={SMALL_PIXEL} style={small} innerStyle={smallHop} />
              <PengStage pixel={BIG_PIXEL} style={big} />
              <StarBurst style={burst(HATCH_AT - 70)} />
              <StarBurst style={burst(GROW_AT - 70)} />
            </>
          )}
        </View>
        <CharacterSlot who={PARTNER} label="짝꿍" />
      </View>

      <View style={styles.expTrack}>
        <Animated.View style={[styles.expFill, exp]} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { borderRadius: 32, overflow: 'hidden' },
  // 바탕(primarySoft)과 구분되게 primaryLine을 연하게 깐다
  cardTint: { ...StyleSheet.absoluteFill, backgroundColor: colors.primaryLine, opacity: 0.5 },
  haloOuter: { position: 'absolute', top: 44, alignSelf: 'center', width: 300, height: 300, borderRadius: 150, backgroundColor: colors.white, opacity: 0.55 },
  haloInner: { position: 'absolute', top: 84, alignSelf: 'center', width: 220, height: 220, borderRadius: 110, backgroundColor: colors.white },
  sparkle: { position: 'absolute' },
  ground: { position: 'absolute', bottom: 44, alignSelf: 'center' },
  stage: { position: 'absolute', left: 0, right: 0, bottom: 62, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 4 },
  eggSlot: { ...EGG_SLOT },
  slotFill: { position: 'absolute', left: 0, bottom: 0, ...EGG_SLOT },
  eggFrame: { position: 'absolute', left: EGG_LEFT, bottom: 0, width: EGG_FRAME, height: EGG_FRAME },
  peng: { position: 'absolute', bottom: 0, transformOrigin: '50% 100%' },
  wobbleOrigin: { transformOrigin: EGG_WOBBLE_ORIGIN },
  crackDot: { position: 'absolute', width: EGG_SCALE, height: EGG_SCALE, backgroundColor: colors.text },
  expTrack: { position: 'absolute', bottom: 22, alignSelf: 'center', width: EXP_WIDTH, height: 8, borderRadius: 4, backgroundColor: colors.white, overflow: 'hidden' },
  expFill: { width: EXP_WIDTH, height: 8, borderRadius: 4, backgroundColor: colors.primary },
})
