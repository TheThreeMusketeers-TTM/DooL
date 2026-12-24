import { useEffect, useState } from 'react'
import { Animated, Pressable, StyleSheet, View } from 'react-native'
import Svg, { Ellipse } from 'react-native-svg'
import { loadMyLook } from '../../auth/startStep.js'
import { Text } from '../../components/AppText.js'
import { PixelCharacter, PixelPet } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { useHardwareBack } from '../../utils/useHardwareBack.js'
import { useReduceMotion } from '../../utils/useReduceMotion.js'
import { useWave } from '../../utils/useWave.js'
import AuthLayout from '../auth/AuthLayout.js'
import WaveDots from '../splash/WaveDots.js'
import InviteCode, { shareCode } from './InviteCode.js'
import MiddleGroup from './MiddleGroup.js'

// 연결 대기. 크기와 간격은 디자인 "완전 최종 · 연결 대기"(390×844) 값이고,
// 배치는 사귄 날짜처럼 제목은 위에, 내용은 제목과 버튼 사이 가운데에 둔다.

// 그림에서 실제로 칠해진 부분 (도트 좌표). 자리를 이 크기로 잡아야 발이 바닥선에 맞는다
const CHARACTER = { x: 4, y: 5, w: 17, h: 27, scale: 3.6 }
const EGG = { x: 3, y: 6, w: 12, h: 14, scale: 3.2 }
const slot = ({ w, h, scale }) => ({ width: w * scale, height: h * scale })
const shift = ({ x, y, scale }) => ({ position: 'absolute', left: -x * scale, top: -y * scale })

const GROUND = { width: 250, height: 42 } // 바닥 타원

/**
 * @param {{ code: string, until: number }|null} props.invite 내 코드
 * @param {string|null} props.problem 서버에 연결하지 못했을 때 안내
 * @param {object} [props.look] 내 캐릭터 { parts, colors }. 없으면 서버에서 받는다
 * @param {() => void} props.onBack 커플 연결 화면으로
 */
export default function WaitingScreen({ invite, problem, look: given, onBack }) {
  const [loaded, setLoaded] = useState(null)
  const look = given ?? loaded
  const bob = useWave(1800, !useReduceMotion())
  useHardwareBack(onBack)

  useEffect(() => {
    if (given) return undefined
    let current = true
    loadMyLook().then((next) => current && setLoaded(next))
    return () => {
      current = false
    }
  }, [given])

  const footer = (
    <View style={styles.footer}>
      <Pressable
        onPress={() => shareCode(invite.code)}
        disabled={!invite}
        style={({ pressed }) => [styles.resend, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityState={{ disabled: !invite }}
      >
        <Text style={[styles.resendText, !invite && styles.off]}>코드 다시 보내기</Text>
      </Pressable>
    </View>
  )

  return (
    <AuthLayout label="STEP 3 / 3" title="짝꿍을 기다리는 중" oneLineTitle onBack={onBack} footer={footer}>
      <View style={styles.status}>
        <WaveDots color={colors.heart} />
        <Text style={styles.statusText}>코드를 넣으면 자동으로 넘어가요</Text>
      </View>

      <MiddleGroup notice={problem}>
        <View style={styles.card}>
          <View style={styles.scene}>
            <View>
              <View style={styles.ground} pointerEvents="none">
                <Svg width={GROUND.width} height={GROUND.height}>
                  <Ellipse cx={GROUND.width / 2} cy={GROUND.height / 2} rx={GROUND.width / 2} ry={GROUND.height / 2} fill={colors.primaryLine} />
                </Svg>
              </View>
              <View style={styles.stage}>
                <View style={slot(CHARACTER)} accessible accessibilityRole="image" accessibilityLabel="내 캐릭터">
                  {look && <PixelCharacter parts={look.parts} colors={look.colors} scale={CHARACTER.scale} style={shift(CHARACTER)} />}
                </View>
                <Animated.View
                  style={[slot(EGG), styles.egg, { transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }]}
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel="펫 알"
                >
                  <PixelPet pet="PENG" level={1} scale={EGG.scale} style={shift(EGG)} />
                </Animated.View>
                <View style={[slot(CHARACTER), styles.empty]} accessible accessibilityLabel="아직 비어 있는 짝꿍 자리">
                  <Text style={styles.emptyText}>?</Text>
                </View>
              </View>
            </View>
          </View>
          <View style={styles.divider} />
          <InviteCode invite={invite} onCard />
        </View>
      </MiddleGroup>
    </AuthLayout>
  )
}

const styles = StyleSheet.create({
  status: { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusText: { fontSize: 11, letterSpacing: 0.6, color: colors.muted },
  card: { paddingHorizontal: 20, paddingBottom: 20, borderRadius: 28, backgroundColor: colors.primarySoft },
  scene: { height: 200, paddingBottom: 34, alignItems: 'center', justifyContent: 'flex-end' },
  divider: { height: 1, marginBottom: 16, backgroundColor: colors.primaryLine },
  // 타원이 캐릭터 줄보다 넓어서, 양옆으로 똑같이 넓힌 상자 안에서 가운데 정렬한다
  ground: { position: 'absolute', left: -GROUND.width / 2, right: -GROUND.width / 2, bottom: -10, alignItems: 'center' },
  stage: { flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  egg: { marginBottom: 4 },
  empty: { borderRadius: 30, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.primaryLine, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 20, color: colors.primary },
  footer: { paddingBottom: 18 },
  resend: { height: 52, borderRadius: 26, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  resendText: { fontSize: 15, color: colors.text },
  off: { color: colors.faint },
  pressed: { opacity: 0.8 },
})
