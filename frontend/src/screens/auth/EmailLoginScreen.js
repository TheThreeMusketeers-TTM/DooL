import { useRef, useState } from 'react'
import { Pressable, StyleSheet } from 'react-native'
import { loginWithEmail } from '../../api/auth.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthButton from './AuthButton.js'
import AuthField from './AuthField.js'
import AuthLayout from './AuthLayout.js'
import { authErrorMessage } from './authMessages.js'
import useKeepButtonVisible from './useKeepButtonVisible.js'

/**
 * 이메일 로그인. 둘 다 입력하면 로그인 버튼이 켜진다. 틀리면 입력칸 아래에 안내.
 * @param {string} [props.initialEmail] 비밀번호 찾기에서 돌아오면 쓰던 이메일을 채워 둔다
 * @param {string|null} [props.notice] 제목 아래 안내 (비밀번호를 바꿨어요)
 * @param {(email: string) => void} props.onForgot 비밀번호 찾기로. 지금 쓴 이메일을 넘긴다
 * @param {(next: object) => void} props.onDone 로그인 성공. next는 api/auth.js의 Next
 */
export default function EmailLoginScreen({ initialEmail = '', notice = null, onBack, onSignup, onForgot, onDone }) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const passwordRef = useRef(null)
  const { scrollRef, lastField } = useKeepButtonVisible()

  const ready = email.trim().length > 0 && password.length > 0

  const submit = async () => {
    if (!ready || loading) return
    setLoading(true)
    setError(null)
    try {
      onDone(await loginWithEmail(email, password))
    } catch (e) {
      setError(authErrorMessage(e))
      setLoading(false)
    }
  }

  const footer = (
    <>
      <AuthButton label="로그인" onPress={submit} disabled={!ready} loading={loading} />
      <Pressable onPress={onSignup} style={styles.signup} accessibilityRole="button">
        <Text style={styles.signupText}>
          계정이 없나요? <Text style={styles.signupStrong}>이메일로 가입하기</Text>
        </Text>
      </Pressable>
    </>
  )

  return (
    <AuthLayout label="LOG IN" title="이메일로 로그인" onBack={onBack} footer={footer} scrollRef={scrollRef}>
      {notice && (
        <Text style={styles.notice} accessibilityRole="alert">
          {notice}
        </Text>
      )}
      <AuthField
        style={styles.first}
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
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />
      <AuthField
        {...lastField}
        ref={passwordRef}
        style={styles.next}
        label="PASSWORD"
        placeholder="비밀번호"
        value={password}
        onChangeText={(v) => {
          setPassword(v)
          setError(null)
        }}
        secureTextEntry
        textContentType="password"
        autoComplete="current-password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <Pressable onPress={() => onForgot(email.trim())} disabled={loading} style={styles.forgot} accessibilityRole="button">
        <Text style={styles.forgotText}>비밀번호를 잊으셨나요?</Text>
      </Pressable>
    </AuthLayout>
  )
}

const styles = StyleSheet.create({
  first: { marginTop: 28 },
  next: { marginTop: 18 },
  notice: { marginTop: 10, fontSize: 13, lineHeight: 20, color: colors.primaryText },
  forgot: { alignSelf: 'flex-start', height: 44, marginTop: 4, justifyContent: 'center' },
  forgotText: { fontSize: 13, color: colors.muted },
  error: { marginTop: 10, fontSize: 13, color: colors.danger },
  signup: { height: 44, marginTop: 8, marginBottom: 14, alignItems: 'center', justifyContent: 'center' },
  signupText: { fontSize: 13, color: colors.muted },
  signupStrong: { color: colors.primary },
})
