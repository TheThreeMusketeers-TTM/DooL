import { useState } from 'react'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { loginWithSocial } from '../../api/auth.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthButton from './AuthButton.js'
import HatchingScene from './HatchingScene.js'
import { authErrorMessage } from './authMessages.js'

const LOGO = require('../../../assets/logo.png')
const LOGO_TOP = 44
const LOGO_HEIGHT = 38
const BOTTOM_PADDING = 20
const LOGO_WIDTH = Math.round((LOGO_HEIGHT * 1100) / 274) // logo.png 1100×274

const SOCIAL = [
  { provider: 'kakao', label: '카카오로 시작하기' },
  { provider: 'naver', label: '네이버로 시작하기' },
  { provider: 'google', label: 'Google로 시작하기' },
]

/**
 * 로그인 첫 화면. 소셜 로그인(처음이면 자동 가입)과 이메일 로그인·가입으로 가는 길.
 * @param {(provider: string, step: string) => void} props.onSocialDone 소셜 로그인 성공. step은 api/auth.js nextStep 값
 * @param {() => void} props.onEmailLogin
 * @param {() => void} props.onSignup
 */
export default function LoginScreen({ onSocialDone, onEmailLogin, onSignup }) {
  const insets = useSafeAreaInsets()
  const [loading, setLoading] = useState(null) // 누른 소셜 버튼
  const [error, setError] = useState(null)

  const startSocial = async (provider) => {
    if (loading) return
    setLoading(provider)
    setError(null)
    try {
      const step = await loginWithSocial(provider)
      onSocialDone(provider, step)
    } catch (e) {
      setError(authErrorMessage(e))
    } finally {
      setLoading(null)
    }
  }

  return (
    <View style={styles.screen}>
      {/* 상태 표시줄 아래에서 44 */}
      <View style={[styles.logoWrap, { paddingTop: insets.top + LOGO_TOP }]}>
        <Image source={LOGO} style={styles.logo} resizeMode="contain" accessibilityLabel="DooL" />
      </View>

      <HatchingScene style={styles.scene} />

      <View style={[styles.bottom, { paddingBottom: BOTTOM_PADDING + insets.bottom }]}>
        <View style={styles.buttons}>
          {SOCIAL.map(({ provider, label }) => (
            <AuthButton key={provider} variant={provider} label={label} loading={loading === provider} onPress={() => startSocial(provider)} />
          ))}
        </View>
        <Text style={[styles.notice, error && styles.error]} accessibilityLiveRegion="polite">
          {error ?? '처음이면 로그인과 함께 자동으로 가입돼요'}
        </Text>
        <View style={styles.links}>
          <Pressable onPress={onEmailLogin} style={styles.link} accessibilityRole="button">
            <Text style={styles.linkText}>이메일로 로그인</Text>
          </Pressable>
          <View style={styles.divider} />
          <Pressable onPress={onSignup} style={styles.link} accessibilityRole="button">
            <Text style={[styles.linkText, styles.linkStrong]}>이메일로 가입하기</Text>
          </Pressable>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primarySoft },
  logoWrap: { alignItems: 'center' },
  logo: { width: LOGO_WIDTH, height: LOGO_HEIGHT },
  scene: { flex: 1, minHeight: 0, marginTop: 20, marginHorizontal: 16 },
  bottom: { paddingTop: 24 },
  buttons: { paddingHorizontal: 24, gap: 8 },
  notice: { marginTop: 10, textAlign: 'center', fontSize: 12, color: colors.muted, paddingHorizontal: 24 },
  error: { color: colors.danger },
  links: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  link: { height: 40, paddingHorizontal: 12, justifyContent: 'center' },
  linkText: { fontSize: 13, color: colors.text },
  linkStrong: { color: colors.primaryText },
  divider: { width: 1, height: 12, backgroundColor: colors.line },
})
