import { PixelRatio, Pressable, StyleSheet, View } from 'react-native'
import Svg, { Circle, Line } from 'react-native-svg'
import { DEFAULT_COUPLE } from '../../auth/startStep.js'
import { Text } from '../../components/AppText.js'
import { PixelCharacter } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { clipTime, groupClips, minutesApart, pointAt } from './clipGroups.js'

const HOURS = [0, 6, 12, 18]
const HOUR_BOX = 22
const NEEDLE_HIDES = 25 // 바늘이 숫자와 이만큼(분) 가까우면 그 숫자는 비켜 준다
const BUBBLE_BORDER = 3 // 흰 테두리. 원 선과 흐린 동그라미 위에서 깔끔하게 떨어져 보인다
const BUBBLE_GAP = 2 // 보이는 동그라미 사이가 이보다 좁으면 하나로 묶는다
const CHARACTER_BOUNDS = { x: 3, y: 5, w: 19, h: 27 } // 24×32 그림에서 실제로 보이는 부분
const CHARACTER_FILL = 0.88 // 숫자와 붙어 보이지 않게 두 사람을 조금 작게 그린다

const clamp = (min, value, max) => Math.min(max, Math.max(min, value))

/**
 * 시계판 크기에 맞춘 나머지 치수. 바깥부터 동그라미 → 숫자와 바늘 → 두 사람 순서로 자리를 나눈다.
 * 동그라미와 글씨는 시계만큼 커지거나 작아지지 않게 끝을 정해 둔다.
 */
function measure(size) {
  const bubble = Math.round(clamp(28, size * 0.125, 40))
  const ring = (size - bubble) / 2 // 클립이 놓이는 원의 반지름. 동그라미 바깥이 시계판 끝에 닿는다
  const hourGap = 10 + Math.max(0, size - 180) * 0.04
  const hour = ring - bubble / 2 - hourGap
  const full = PixelRatio.roundToNearestPixel((hour - 10) / 32) // 두 사람을 숫자 안쪽에 꽉 채울 때의 도트 하나
  const dot = PixelRatio.roundToNearestPixel(full * CHARACTER_FILL)
  // 고르면 커진다. 작은 폰에서는 한 칸도 크게 보여서, 줄인 만큼만 키워 숫자에 닿지 않게 한다
  const pickedDot = Math.max(PixelRatio.roundToNearestPixel(dot * 1.1), Math.min(full, dot + 1 / PixelRatio.get()))
  return {
    center: size / 2,
    ring,
    hour,
    hourGap,
    // 두 사람 바깥에서 시작해 동그라미 바로 앞에서 끝난다. 그래서 어느 시각이든 가려지지 않는다
    needle: { from: hour - hourGap + 1, to: hour + hourGap - 1 },
    bubble,
    dot,
    pickedDot,
    hourText: Math.round(clamp(9, size * 0.036, 13)),
    countText: Math.round(clamp(10, full * 4.5, 16)),
  }
}

function Bubble({ group: { minute, clips }, names, at, faded, onPress }) {
  const { x, y } = pointAt(at.center, minute, at.ring)
  const inner = at.bubble - BUBBLE_BORDER * 2
  const mine = clips.some((clip) => clip.mine)
  const theirs = clips.some((clip) => !clip.mine)
  const place = [styles.bubble, { left: x - at.bubble / 2, top: y - at.bubble / 2, width: at.bubble, height: at.bubble }]
  const face = (
    <View style={[styles.bubbleInner, { width: inner, height: inner, backgroundColor: mine ? colors.primary : colors.heart }]}>
      {mine && theirs && <View style={styles.bubbleHalf} />}
      {clips.length > 1 && (
        <Text style={[styles.bubbleText, { fontSize: Math.round(at.bubble * 0.36) }]} maxFontSizeMultiplier={1}>
          {clips.length}
        </Text>
      )}
    </View>
  )
  if (faded) {
    return (
      <View style={[place, styles.fadedBubble]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {face}
      </View>
    )
  }
  const [first, last] = [clips[0], clips.at(-1)]
  const who = [mine && names.me, theirs && names.partner].filter(Boolean).join(', ')
  const label =
    clips.length === 1 ? `${clipTime(first.minuteOfDay)} ${who}의 클립 재생` : `${clipTime(first.minuteOfDay)}부터 ${clipTime(last.minuteOfDay)}까지 ${who}의 클립 ${clips.length}개 재생`
  return (
    <Pressable onPress={onPress} hitSlop={4} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [place, pressed && styles.pressed]}>
      {face}
    </Pressable>
  )
}

// 두 사람 중 하나. 발밑 점이 시계판에서 그 사람의 색이다. 고르면 도트가 조금 커지고 점이 길어진다
function Person({ look, name, color, dot, pickedDot, picked, faded, onPress }) {
  const { x, y, w, h } = CHARACTER_BOUNDS
  const slot = { width: w * dot, height: h * dot }
  const scale = picked ? pickedDot : dot
  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 4 }}
      accessibilityRole="button"
      accessibilityLabel={`${name}의 클립만 보기`}
      accessibilityState={{ selected: picked }}
      style={[styles.person, faded && styles.faded]}
    >
      <View style={slot}>
        {/* 커져도 발과 가운데는 제자리에 있다 */}
        <PixelCharacter parts={look.parts} colors={look.colors} scale={scale} style={{ position: 'absolute', left: slot.width / 2 - (x + w / 2) * scale, top: slot.height - (y + h) * scale }} />
      </View>
      <View style={{ width: dot * (picked ? 7 : 3), height: dot * 3, marginTop: dot * 1.5, borderRadius: dot * 1.5, backgroundColor: color }} />
    </Pressable>
  )
}

/**
 * 오늘 찍은 클립을 찍은 시각 자리에 놓은 24시간 시계판. 가운데는 두 사람 (왼쪽 나, 오른쪽 짝꿍).
 * @param {number} props.size 시계판 한 변. 안쪽 크기는 모두 여기에 맞춘다
 * @param {object[]} props.clips 오늘 클립, 찍은 순서대로
 * @param {number} props.now 지금 시각 (0시부터 센 분)
 * @param {{ me?: { parts: object, colors: object }|null, partner?: object|null }} props.looks 두 사람의 모습. 못 받은 쪽은 기본 캐릭터
 * @param {{ me: string, partner: string }} props.names
 * @param {'me'|'partner'|null} props.picked 이 사람 클립만 진하게 보인다. null이면 둘 다
 * @param {(who: 'me'|'partner'|null) => void} props.onPick 같은 사람을 다시 누르면 null
 * @param {(clips: object[], groups: object[][]) => void} props.onPlay 동그라미를 눌렀을 때. 그 동그라미의 클립과, 진하게 보이는 모든 동그라미의 클립
 */
export default function ClipClock({ size, clips, now, looks, names, picked, onPick, onPlay }) {
  const at = measure(size)
  // 한 사람만 볼 때는 사람별로 따로 묶는다. 섞여 묶인 동그라미에서 다른 사람 것이 재생되지 않게
  const shown = picked ? clips.filter((clip) => clip.mine === (picked === 'me')) : clips
  const others = picked ? clips.filter((clip) => clip.mine !== (picked === 'me')) : []
  // 어떤 경우든 한 줄이라 글이 바뀌어도 두 사람은 제자리에 있다
  const countText = picked
    ? shown.length > 0
      ? `${names[picked]} ${shown.length}클립`
      : '아직 안 찍었어요'
    : clips.length > 0
      ? `오늘 ${clips.length}클립`
      : '첫 순간을 찍어 봐요'
  const person = (who, color) => (
    <Person
      look={looks[who] ?? DEFAULT_COUPLE[who]}
      name={names[who]}
      color={color}
      dot={at.dot}
      pickedDot={at.pickedDot}
      picked={picked === who}
      faded={picked !== null && picked !== who}
      onPress={() => onPick(picked === who ? null : who)}
    />
  )
  const inner = at.bubble - BUBBLE_BORDER * 2
  const bubbles = groupClips(shown, at.ring, inner + BUBBLE_GAP)
  const fadedBubbles = groupClips(others, at.ring, inner + BUBBLE_GAP)
  // 숫자 자리. 동그라미가 바짝 붙으면 떨어질 때까지 안쪽으로 물러난다
  const hourPoint = (hour) => {
    const room = inner / 2 + at.hourText * 0.65 + at.hourGap
    const near = [...bubbles, ...fadedBubbles].map(({ minute }) => pointAt(at.center, minute, at.ring))
    let back = 0
    let point = pointAt(at.center, hour * 60, at.hour)
    while (back < at.hourGap * 0.7 && near.some(({ x, y }) => Math.hypot(x - point.x, y - point.y) < room)) {
      back += 1
      point = pointAt(at.center, hour * 60, at.hour - back)
    }
    return point
  }
  const from = pointAt(at.center, now, at.needle.from)
  const to = pointAt(at.center, now, at.needle.to)
  const box = { width: size, height: size, viewBox: `0 0 ${size} ${size}` }
  return (
    <View style={[styles.clock, { width: size, height: size }]}>
      <Svg {...box} style={styles.face}>
        <Circle cx={at.center} cy={at.center} r={at.ring} fill="none" stroke={colors.border} strokeWidth={1.5} strokeDasharray="4 4" />
      </Svg>
      {HOURS.filter((hour) => minutesApart(hour * 60, now) > NEEDLE_HIDES).map((hour) => {
        const { x, y } = hourPoint(hour)
        return (
          <View key={hour} style={[styles.hour, { left: x - HOUR_BOX / 2, top: y - HOUR_BOX / 2 }]}>
            <Text style={{ fontSize: at.hourText, color: colors.muted }} maxFontSizeMultiplier={1}>
              {hour}
            </Text>
          </View>
        )
      })}

      <View style={styles.center}>
        <View style={{ flexDirection: 'row', gap: at.dot * 3 }}>
          {person('me', colors.primary)}
          {person('partner', colors.heart)}
        </View>
        <Text style={{ marginTop: at.dot * 2.5, fontSize: at.countText, color: colors.text }} numberOfLines={1} maxFontSizeMultiplier={1.2} accessibilityLabel={`지금 ${clipTime(now)}, ${countText}`}>
          {countText}
        </Text>
        {/* 나타나도 두 사람이 움직이지 않게 자리를 차지하지 않는다 */}
        {picked && (
          <Pressable onPress={() => onPick(null)} hitSlop={{ top: 4, bottom: 12, left: 16, right: 16 }} accessibilityRole="button" style={styles.showAll}>
            <Text style={{ fontSize: Math.max(9, at.countText - 3), color: colors.primaryText }} maxFontSizeMultiplier={1}>
              전체 보기
            </Text>
          </Pressable>
        )}
      </View>

      {fadedBubbles.map((group) => (
        <Bubble key={group.clips[0].id} group={group} names={names} at={at} faded />
      ))}
      {bubbles.map((group) => (
        <Bubble key={group.clips[0].id} group={group} names={names} at={at} onPress={() => onPlay(group.clips, bubbles.map((bubble) => bubble.clips))} />
      ))}

      <View style={styles.face} pointerEvents="none">
        <Svg {...box}>
          <Line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={colors.text} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  clock: { alignItems: 'center', justifyContent: 'center' },
  face: { position: 'absolute', top: 0, left: 0 },
  hour: { position: 'absolute', width: HOUR_BOX, height: HOUR_BOX, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center' },
  showAll: { position: 'absolute', top: '100%', marginTop: 5 },
  person: { alignItems: 'center' },
  bubble: { position: 'absolute', borderRadius: 999, borderWidth: BUBBLE_BORDER, borderColor: colors.white, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  bubbleInner: { borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  bubbleHalf: { position: 'absolute', top: 0, right: 0, bottom: 0, width: '50%', backgroundColor: colors.heart },
  bubbleText: { color: colors.white },
  faded: { opacity: 0.3 },
  fadedBubble: { opacity: 0.2 },
  pressed: { opacity: 0.7 },
})
