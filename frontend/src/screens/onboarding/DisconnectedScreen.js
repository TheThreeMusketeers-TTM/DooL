import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Ellipse } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { PixelPet } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { useReduceMotion } from '../../utils/useReduceMotion.js'
import { useWave } from '../../utils/useWave.js'
import { useCancelSignup } from './CancelSignup.js'

// 연결 끊김. 짝꿍이 탈퇴해서 혼자 남은 사람이 사귄 날짜를 다시 정하기 전에 본다.
// 캐릭터도 함께 지워지므로 로그인 화면과 같은 알을 보여 준다.
// 뒤로 갈 곳이 없어서 뒤로 버튼이 없고, 안드로이드 뒤로 버튼은 폰의 기본 동작대로 앱 밖으로 나간다.

// 그림에서 실제로 칠해진 부분 (도트 좌표). 자리를 이 크기로 잡아야 알이 바닥선에 맞는다
const EGG = { x: 3, y: 6, w: 12, h: 14 }
const EGG_SCALE = 7
const GROUND = { width: 92, height: 16 } // 바닥 타원

/**
 * @param {() => void} props.onRestart 사귄 날짜로
 * @param {() => void} props.onCanceled 탈퇴해서 계정을 지웠을 때
 * @param {() => void} props.onConnected 탈퇴하려는데 이미 새 짝꿍과 연결돼 있을 때
 */
export default function DisconnectedScreen({ onRestart, onCanceled, onConnected }) {
  const insets = useSafeAreaInsets()
  const bob = useWave(1800, !useReduceMotion())
  const { canceling, askCancel } = useCancelSignup(true, onCanceled, onConnected)

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content} alwaysBounceVertical={false}>
        <View>
          <View style={styles.ground} pointerEvents="none">
            <Svg width={GROUND.width} height={GROUND.height}>
              <Ellipse cx={GROUND.width / 2} cy={GROUND.height / 2} rx={GROUND.width / 2} ry={GROUND.height / 2} fill={colors.primaryLine} />
            </Svg>
          </View>
          <Animated.View
            style={[styles.egg, { transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }]}
            accessible
            accessibilityRole="image"
            accessibilityLabel="펫 알"
          >
            <PixelPet pet="PENG" level={1} scale={EGG_SCALE} style={styles.eggSprite} />
          </Animated.View>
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
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingTop: 64, paddingBottom: 16 }, // 아래 버튼까지 친 화면 전체에서 가운데쯤 오게 위를 더 띄운다
  // 타원이 알보다 넓어서, 양옆으로 똑같이 넓힌 상자 안에서 가운데 정렬한다
  ground: { position: 'absolute', left: -GROUND.width / 2, right: -GROUND.width / 2, bottom: -GROUND.height / 2, alignItems: 'center' },
  egg: { width: EGG.w * EGG_SCALE, height: EGG.h * EGG_SCALE },
  eggSprite: { position: 'absolute', left: -EGG.x * EGG_SCALE, top: -EGG.y * EGG_SCALE },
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
