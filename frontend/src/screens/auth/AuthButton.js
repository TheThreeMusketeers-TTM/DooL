import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

// 로그인·가입 화면의 둥근 버튼.
// kakao · naver · google: 로그인 화면의 소셜 버튼 (52px)
// primary: 입력 화면 아래의 잉크색 버튼 (54px). 못 누를 때는 회색

function KakaoMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 6l-1 3.6c-.1.3.3.6.6.4l4.3-2.8c.3 0 .6.1.9.1 5 0 9-3.1 9-7S17 4 12 4z"
        fill={colors.kakaoText}
      />
    </Svg>
  )
}

function NaverMark() {
  return (
    <View style={styles.naverMark}>
      <Text style={styles.naverMarkText}>N</Text>
    </View>
  )
}

// 구글 G는 브랜드 파랑 대신 잉크색으로 둔다 (colors.js에 없는 색)
function GoogleMark() {
  return <Text style={styles.googleMark}>G</Text>
}

const OUTLINE = { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border }

const VARIANTS = {
  kakao: { box: { backgroundColor: colors.kakao }, text: { color: colors.kakaoText }, mark: <KakaoMark /> },
  naver: { box: OUTLINE, text: null, mark: <NaverMark /> },
  google: { box: OUTLINE, text: null, mark: <GoogleMark /> },
}

/**
 * @param {'kakao'|'naver'|'google'|'primary'} props.variant
 * @param {string} props.label
 * @param {boolean} props.disabled primary만: 회색으로 바뀌고 누를 수 없다
 * @param {boolean} props.loading 글씨 대신 도는 표시. 누를 수 없다
 */
export default function AuthButton({ variant = 'primary', label, onPress, disabled = false, loading = false }) {
  if (variant === 'primary') {
    const off = disabled || loading
    return (
      <Pressable
        onPress={onPress}
        disabled={off}
        accessibilityRole="button"
        accessibilityState={{ disabled: off, busy: loading }}
        style={({ pressed }) => [styles.primary, disabled && styles.primaryOff, pressed && styles.pressed]}
      >
        {loading ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={[styles.label, styles.primaryLabel, disabled && styles.primaryLabelOff]}>{label}</Text>
        )}
      </Pressable>
    )
  }

  const v = VARIANTS[variant]
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityState={{ busy: loading }}
      style={({ pressed }) => [styles.social, v.box, pressed && styles.pressed]}
    >
      {loading ? (
        <ActivityIndicator color={v.text?.color ?? colors.text} />
      ) : (
        <>
          {v.mark}
          <Text style={[styles.label, v.text]}>{label}</Text>
        </>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  social: { height: 52, borderRadius: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primary: { height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text },
  primaryOff: { backgroundColor: colors.line },
  pressed: { opacity: 0.8 },
  label: { fontSize: 15, color: colors.text },
  primaryLabel: { color: colors.white },
  primaryLabelOff: { color: colors.muted },
  naverMark: { width: 16, height: 16, borderRadius: 3, backgroundColor: colors.naver, alignItems: 'center', justifyContent: 'center' },
  naverMarkText: { fontSize: 10, lineHeight: 12, color: colors.white },
  googleMark: { fontSize: 15, color: colors.text },
})
