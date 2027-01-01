import { useState } from 'react'
import { Pressable, StyleSheet } from 'react-native'
import { isEmailFormat } from '../../api/auth.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthButton from './AuthButton.js'
import AuthField from './AuthField.js'
import ResetLayout from './ResetLayout.js'
import { authErrorMessage } from './authMessages.js'
import useKeepButtonVisible from './useKeepButtonVisible.js'

/**
 * 비밀번호 찾기 1단계: 코드를 받을 이메일.
 * @param {string} props.initialEmail 로그인 화면에 쓰던 이메일
 * @param {string|null} props.notice 처음부터 다시 하게 된 까닭
 * @param {(email: string) => Promise<void>} props.onSend 코드 보내기. 실패하면 던진다
 * @param {(email: string) => void} props.onLogin 이메일 로그인으로. 지금 쓴 이메일을 넘긴다
 */
export default function ResetEmailScreen({ initialEmail, notice, onBack, onSend, onLogin }) {
  const [email, setEmail] = useState(initialEmail)
  const [error, setError] = useState(notice)
  const [loading, setLoading] = useState(false)
  const { scrollRef, lastField } = useKeepButtonVisible()

  const ready = isEmailFormat(email)

  const submit = async () => {
    if (!ready || loading) return
    setLoading(true)
    setError(null)
    try {
      await onSend(email)
    } catch (e) {
      setError(e.code === 'INVALID_INPUT' ? '이메일 형식을 확인해 주세요' : authErrorMessage(e))
      setLoading(false)
    }
  }

  const footer = (
    <>
      <AuthButton label="인증 코드 받기" onPress={submit} disabled={!ready} loading={loading} />
      <Pressable onPress={() => onLogin(email.trim())} style={styles.login} accessibilityRole="button">
        <Text style={styles.loginText}>
          비밀번호가 기억났나요? <Text style={styles.loginStrong}>로그인</Text>
        </Text>
      </Pressable>
    </>
  )

  return (
    <ResetLayout
      icon="lock"
      title="비밀번호 찾기"
      guide={'이메일로 인증 코드를 보내 드려요.\n소셜로 가입했다면 소셜 버튼으로 로그인해 주세요.'}
      onBack={onBack}
      footer={footer}
      scrollRef={scrollRef}
    >
      <AuthField
        {...lastField}
        label="EMAIL"
        placeholder="가입한 이메일"
        value={email}
        onChangeText={(v) => {
          setEmail(v)
          setError(null)
        }}
        keyboardType="email-address"
        textContentType="username"
        autoComplete="email"
        returnKeyType="send"
        onSubmitEditing={submit}
        submitBehavior="submit"
      />
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
    </ResetLayout>
  )
}

const styles = StyleSheet.create({
  error: { marginTop: 10, fontSize: 13, color: colors.danger },
  // 이메일 로그인 화면의 "계정이 없나요?" 줄과 같은 모양
  login: { height: 44, marginTop: 8, marginBottom: 14, alignItems: 'center', justifyContent: 'center' },
  loginText: { fontSize: 13, color: colors.muted },
  loginStrong: { color: colors.primary },
})
