import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Ellipse, Path } from 'react-native-svg'
import { loadMyLook } from '../../auth/startStep.js'
import { Text } from '../../components/AppText.js'
import { PixelCharacter } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { useCancelSignup } from './CancelSignup.js'

// 연결 끊김. 짝꿍이 탈퇴해서 돌아온 사람이 사귄 날짜를 다시 정하기 전에 본다.
// 뒤로 갈 곳이 없어서 뒤로 버튼이 없고, 안드로이드 뒤로 버튼은 폰의 기본 동작대로 앱 밖으로 나간다.

const SCALE = 5
// 그림에서 실제로 칠해진 부분 (도트 좌표). 자리를 이 크기로 잡아야 발이 바닥선에 맞는다
const CHARACTER = { x: 4, y: 5, w: 17, h: 27 }
const GROUND = { width: 260, height: 44 } // 바닥 타원

// 가운데에 금이 간 도트 하트
const HEART = [
  '..hhh...hhh..',
  '.hhhhh.hhhhh.',
  'hhhhhh.hhhhhh',
  'hhhhh.hhhhhhh',
  'hhhhhh.hhhhhh',
  'hhhhhhh.hhhhh',
  '.hhhhh.hhhhh.',
  '..hhh.hhhhh..',
  '...hhh.hhh...',
  '....hhh.h....',
  '.....h.h.....',
]
const HEART_SIZE = { width: HEART[0].length * SCALE, height: HEART.length * SCALE }
const HEART_PATH = HEART.flatMap((row, y) => [...row].map((dot, x) => (dot === 'h' ? `M${x * SCALE} ${y * SCALE}h${SCALE}v${SCALE}h-${SCALE}z` : ''))).join('')

/**
 * @param {() => void} props.onRestart 사귄 날짜로
 * @param {() => void} props.onCanceled 탈퇴해서 계정을 지웠을 때
 * @param {() => void} props.onConnected 탈퇴하려는데 이미 새 짝꿍과 연결돼 있을 때
 */
export default function DisconnectedScreen({ onRestart, onCanceled, onConnected }) {
  const insets = useSafeAreaInsets()
  const [look, setLook] = useState(null)
  const { canceling, askCancel } = useCancelSignup(true, onCanceled, onConnected)

  useEffect(() => {
    let current = true
    loadMyLook().then((next) => current && setLook(next))
    return () => {
      current = false
    }
  }, [])

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content} alwaysBounceVertical={false}>
        <View style={styles.stage}>
          <View style={styles.ground} pointerEvents="none">
            <Svg width={GROUND.width} height={GROUND.height}>
              <Ellipse cx={GROUND.width / 2} cy={GROUND.height / 2} rx={GROUND.width / 2} ry={GROUND.height / 2} fill={colors.primaryLine} />
            </Svg>
          </View>
          <View style={styles.character} accessible accessibilityRole="image" accessibilityLabel="내 캐릭터">
            {look && <PixelCharacter parts={look.parts} colors={look.colors} scale={SCALE} style={styles.characterSprite} />}
          </View>
          <View style={styles.heart} accessible accessibilityRole="image" accessibilityLabel="금 간 하트">
            <Svg {...HEART_SIZE}>
              <Path d={HEART_PATH} fill={colors.heart} />
            </Svg>
          </View>
        </View>

        <Text style={styles.title} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          짝꿍과의 연결이 끊겼어요
        </Text>
        <Text style={styles.desc}>새 짝꿍과 다시 시작하거나 탈퇴할 수 있어요</Text>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 18 + insets.bottom }]}>
        <Pressable onPress={onRestart} disabled={canceling} style={({ pressed }) => [styles.button, styles.restart, pressed && styles.pressed]} accessibilityRole="button">
          <Text style={[styles.label, styles.restartLabel]}>새 짝꿍과 다시 시작하기</Text>
        </Pressable>
        <Pressable
          onPress={askCancel}
          disabled={canceling}
          style={({ pressed }) => [styles.button, styles.withdraw, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="탈퇴하기"
          accessibilityState={{ disabled: canceling, busy: canceling }}
        >
          {canceling ? <ActivityIndicator color={colors.text} /> : <Text style={styles.label}>탈퇴하기</Text>}
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primarySoft },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 16 },
  stage: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 20 },
  // 타원이 그림 줄보다 넓어서, 양옆으로 똑같이 넓힌 상자 안에서 가운데 정렬한다
  ground: { position: 'absolute', left: -GROUND.width / 2, right: -GROUND.width / 2, bottom: -10, alignItems: 'center' },
  character: { width: CHARACTER.w * SCALE, height: CHARACTER.h * SCALE },
  characterSprite: { position: 'absolute', left: -CHARACTER.x * SCALE, top: -CHARACTER.y * SCALE },
  heart: { marginBottom: 40 },
  title: { marginTop: 46, fontSize: 26, lineHeight: 35, color: colors.text, textAlign: 'center' },
  desc: { marginTop: 10, fontSize: 15, lineHeight: 24, color: colors.text2, textAlign: 'center' },
  footer: { paddingTop: 12, paddingHorizontal: 24, gap: 8 },
  button: { height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  restart: { backgroundColor: colors.primary },
  withdraw: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  pressed: { opacity: 0.8 },
  label: { fontSize: 15, color: colors.text },
  restartLabel: { color: colors.white },
})
