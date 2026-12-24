import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { checkEmail, isEmailFormat, isPasswordFormat, signupWithEmail } from '../../api/auth.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthButton from './AuthButton.js'
import AuthField from './AuthField.js'
import AuthLayout from './AuthLayout.js'
import TermsChecklist, { NO_AGREEMENTS, requiredAgreed } from './TermsChecklist.js'
import { authErrorMessage } from './authMessages.js'

const CHECK_DELAY_MS = 500 // 입력을 멈추고 이만큼 지나면 중복 확인

// 이메일 상태 → 입력칸 아래 안내
const EMAIL_HINTS = {
  idle: null,
  invalid: { text: '이메일 형식을 확인해 주세요', tone: 'error' },
  checking: { text: '확인하는 중…', tone: 'muted' },
  available: { text: '✓ 사용할 수 있어요', tone: 'ok' },
  taken: { text: '이미 가입된 이메일이에요', tone: 'error' },
  // 중복 확인에 실패해도 가입은 할 수 있다 (서버가 가입할 때 다시 확인한다)
  unknown: { text: '중복 확인을 하지 못했어요', tone: 'muted' },
}

/** 이메일을 고칠 때마다 잠시 기다렸다가 중복 확인. 늦게 온 옛 결과는 버린다 */
function useEmailStatus(email) {
  const [status, setStatus] = useState('idle')
  const latest = useRef(0)

  useEffect(() => {
    const id = ++latest.current
    if (!email.trim()) {
      setStatus('idle')
      return undefined
    }
    if (!isEmailFormat(email)) {
      setStatus('idle')
      const timer = setTimeout(() => setStatus('invalid'), CHECK_DELAY_MS)
      return () => clearTimeout(timer)
    }
    setStatus('checking')
    const timer = setTimeout(async () => {
      let next
      try {
        next = (await checkEmail(email)) ? 'available' : 'taken'
      } catch {
        next = 'unknown'
      }
      if (id === latest.current) setStatus(next)
    }, CHECK_DELAY_MS)
    return () => clearTimeout(timer)
  }, [email])

  return [status, setStatus]
}

function passwordHint(password) {
  if (!password) return { text: '영문과 숫자를 섞어 8자 이상', tone: 'muted' }
  if (isPasswordFormat(password)) return { text: '✓ 좋아요', tone: 'ok' }
  return { text: '8자 이상, 영문과 숫자를 섞어 주세요', tone: 'error' }
}

function confirmHint(password, confirm) {
  if (!confirm) return null
  return confirm === password ? { text: '✓ 같아요', tone: 'ok' } : { text: '비밀번호가 달라요', tone: 'error' }
}

/**
 * 이메일 가입. 이메일·비밀번호·비밀번호 확인과 필수 약관을 다 채워야 가입하기가 켜진다.
 * @param {() => void} props.onDone 가입 성공 (바로 로그인된다) → 캐릭터 만들기
 */
export default function SignupScreen({ onBack, onDone }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [agreements, setAgreements] = useState(NO_AGREEMENTS)
  const [emailStatus, setEmailStatus] = useEmailStatus(email)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const passwordRef = useRef(null)
  const confirmRef = useRef(null)

  const emailOk = emailStatus === 'available' || emailStatus === 'unknown'
  const ready = emailOk && isPasswordFormat(password) && confirm === password && requiredAgreed(agreements)

  const submit = async () => {
    if (!ready || loading) return
    setLoading(true)
    setError(null)
    try {
      await signupWithEmail({ email, password, agreements })
      onDone()
    } catch (e) {
      if (e.code === 'EMAIL_ALREADY_EXISTS') setEmailStatus('taken')
      else setError(authErrorMessage(e))
      setLoading(false)
    }
  }

  const emailHint = EMAIL_HINTS[emailStatus]
  const pwHint = passwordHint(password)
  const pw2Hint = confirmHint(password, confirm)

  const footer = (
    <View style={styles.footer}>
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <AuthButton label="가입하기" onPress={submit} disabled={!ready} loading={loading} />
    </View>
  )

  return (
    <AuthLayout label="SIGN UP" title="이메일로 가입" onBack={onBack} footer={footer}>
      <AuthField
        style={styles.first}
        label="EMAIL"
        placeholder="이메일"
        value={email}
        onChangeText={setEmail}
        hint={emailHint?.text}
        hintTone={emailHint?.tone}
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
        placeholder="8자 이상, 영문+숫자"
        value={password}
        onChangeText={setPassword}
        hint={pwHint.text}
        hintTone={pwHint.tone}
        secureTextEntry
        textContentType="newPassword"
        autoComplete="new-password"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        submitBehavior="submit"
      />
      <AuthField
        ref={confirmRef}
        style={styles.next}
        label="PASSWORD AGAIN"
        placeholder="한 번 더"
        value={confirm}
        onChangeText={setConfirm}
        hint={pw2Hint?.text}
        hintTone={pw2Hint?.tone}
        secureTextEntry
        textContentType="newPassword"
        autoComplete="new-password"
        returnKeyType="done"
      />
      <TermsChecklist style={styles.terms} value={agreements} onChange={setAgreements} />
    </AuthLayout>
  )
}

const styles = StyleSheet.create({
  first: { marginTop: 28 },
  next: { marginTop: 18 },
  terms: { marginTop: 22 },
  footer: { paddingBottom: 18 },
  error: { marginBottom: 10, fontSize: 13, color: colors.danger, textAlign: 'center' },
})
