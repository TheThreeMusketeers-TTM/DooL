import { useRef, useState } from 'react'
import { normalizeEmail, requestResetCode, resetPassword, verifyResetCode } from '../../api/auth.js'
import { useHardwareBack } from '../../utils/useHardwareBack.js'
import { authErrorMessage } from './authMessages.js'
import ResetCodeScreen, { RESEND_SECONDS } from './ResetCodeScreen.js'
import ResetEmailScreen from './ResetEmailScreen.js'
import ResetPasswordScreen from './ResetPasswordScreen.js'

/**
 * 비밀번호 찾기: 이메일 → 인증 코드 → 새 비밀번호. 코드가 맞으면 받는 토큰은 여기에만 두고 폰에 저장하지 않는다.
 * @param {string} props.initialEmail 로그인 화면에 쓰던 이메일
 * @param {(email: string) => void} props.onCancel 그만두고 이메일 로그인으로
 * @param {(email: string) => void} props.onDone 새 비밀번호를 저장했다
 */
export default function PasswordResetFlow({ initialEmail, onCancel, onDone }) {
  const [step, setStep] = useState('EMAIL') // EMAIL | CODE | PASSWORD
  const [email, setEmail] = useState(initialEmail)
  const [sent, setSent] = useState(null) // 마지막으로 보낸 코드 { email, at, dead }. dead는 더 쓸 수 없는 까닭
  const [token, setToken] = useState(null)
  const [notice, setNotice] = useState(null)
  // 응답을 기다리는 동안 뒤로 갔으면 늦게 온 결과로 화면을 넘기지 않는다
  const current = useRef('EMAIL')

  const go = (next) => {
    current.current = next
    setStep(next)
  }

  const leave = (typed) => {
    current.current = null
    onCancel(typed)
  }

  const back = () => {
    if (step === 'CODE') {
      setNotice(null)
      go('EMAIL')
    } else {
      leave(email) // 새 비밀번호 단계에서는 쓴 코드를 다시 쓸 수 없어 로그인으로 나간다
    }
  }

  useHardwareBack(back)

  const send = async (to) => {
    await requestResetCode(to)
    setSent({ email: to, at: Date.now(), dead: null })
  }

  const sendFirst = async (typed) => {
    const to = normalizeEmail(typed)
    setEmail(to)
    // 방금 보낸 이메일이면 새로 보내지 않고 코드 화면으로 돌아간다
    const justSent = sent?.email === to && Date.now() - sent.at < RESEND_SECONDS * 1000
    if (!justSent) await send(to)
    if (current.current === 'EMAIL') go('CODE')
  }

  const verify = async (code) => {
    try {
      const resetToken = await verifyResetCode(email, code)
      setSent(null) // 다 쓴 코드
      if (current.current !== 'CODE') return
      setToken(resetToken)
      go('PASSWORD')
    } catch (e) {
      if (e.code === 'RESET_CODE_LOCKED' || e.code === 'RESET_CODE_EXPIRED') setSent((s) => s && { ...s, dead: e.code })
      throw e
    }
  }

  const save = async (password) => {
    try {
      await resetPassword(token, password)
      if (current.current === 'PASSWORD') onDone(email)
    } catch (e) {
      if (e.code !== 'INVALID_RESET_TOKEN' || current.current !== 'PASSWORD') throw e
      setNotice(authErrorMessage(e))
      setToken(null)
      go('EMAIL')
    }
  }

  switch (step) {
    case 'CODE':
      return (
        <ResetCodeScreen
          email={email}
          sentAt={sent.at}
          dead={sent.dead}
          onBack={back}
          onVerify={verify}
          onResend={() => send(email)}
        />
      )
    case 'PASSWORD':
      return <ResetPasswordScreen onBack={back} onSave={save} />
    default:
      return <ResetEmailScreen initialEmail={email} notice={notice} onBack={back} onSend={sendFirst} onLogin={leave} />
  }
}
