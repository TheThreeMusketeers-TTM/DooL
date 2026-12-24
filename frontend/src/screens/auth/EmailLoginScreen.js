import { useRef, useState } from 'react'
import { Pressable, StyleSheet } from 'react-native'
import { loginWithEmail } from '../../api/auth.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthButton from './AuthButton.js'
import AuthField from './AuthField.js'
import AuthLayout from './AuthLayout.js'
import { authErrorMessage } from './authMessages.js'

/**
 * 이메일 로그인. 둘 다 입력하면 로그인 버튼이 켜진다. 틀리면 입력칸 아래에 안내.
 * @param {(step: string) => void} props.onDone 로그인 성공. step은 api/auth.js nextStep 값
 */
export default function EmailLoginScreen({ onBack, onSignup, onDone }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const passwordRef = useRef(null)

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
          계정이 없어요 · <Text style={styles.signupStrong}>이메일로 가입하기</Text>
        </Text>
      </Pressable>
    </>
  )

  return (
    <AuthLayout label="LOG IN" title="이메일로 로그인" onBack={onBack} footer={footer}>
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
    </AuthLayout>
  )
}

const styles = StyleSheet.create({
  first: { marginTop: 28 },
  next: { marginTop: 18 },
  error: { marginTop: 10, fontSize: 13, color: colors.danger },
  signup: { height: 44, marginTop: 8, marginBottom: 14, alignItems: 'center', justifyContent: 'center' },
  signupText: { fontSize: 13, color: colors.text },
  signupStrong: { color: colors.primaryText },
})
