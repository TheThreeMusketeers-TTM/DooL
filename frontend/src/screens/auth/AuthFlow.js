import { useEffect, useState } from 'react'
import { BackHandler } from 'react-native'
import EmailLoginScreen from './EmailLoginScreen.js'
import LoginScreen from './LoginScreen.js'
import PasswordResetFlow from './PasswordResetFlow.js'
import SignupScreen from './SignupScreen.js'
import TermsScreen from './TermsScreen.js'

// 로그인·가입 화면 묶음. 화면 이동 라이브러리가 정해지기 전이라 이 안에서 상태로 화면을 바꾼다.
// 로그인이 끝나면 onFinish로 다음에 갈 곳만 알려 준다. 그 화면으로 보내는 건 App.js(또는 나중의 내비게이터) 몫이다.
//
//   로그인 ─ 소셜(처음 가입) ─▶ 약관 동의 ─▶ onFinish
//          ├ 이메일로 로그인 ───────────▶ onFinish
//          │    └ 비밀번호 찾기 ─▶ 이메일로 로그인
//          └ 이메일로 가입하기 ─────────▶ onFinish(사귄 날짜)

/**
 * @param {'LOGIN'|'TERMS'} props.initialScreen 처음 보여 줄 화면. 약관 동의 전에 앱을 껐다 켠 사람은 TERMS부터
 * @param {string} props.initialProvider TERMS부터 시작할 때 가입한 방법
 * @param {(next: import('../../api/auth.js').Next) => void} props.onFinish 로그인 완료. 다음에 갈 곳
 */
export default function AuthFlow({ initialScreen = 'LOGIN', initialProvider = null, onFinish }) {
  const [screen, setScreen] = useState(initialScreen) // LOGIN | EMAIL_LOGIN | PASSWORD_RESET | SIGNUP | TERMS
  const [provider, setProvider] = useState(initialProvider) // 약관 화면 안내용
  const [emailLogin, setEmailLogin] = useState({ email: '', notice: null }) // 이메일 로그인 화면에 채워 둘 것

  const goLogin = () => setScreen('LOGIN')
  const goEmailLogin = (email = '', notice = null) => {
    setEmailLogin({ email, notice })
    setScreen('EMAIL_LOGIN')
  }

  // 안드로이드 뒤로 버튼: 첫 화면이 아니면 첫 화면으로. 비밀번호 찾기는 단계가 있어서 그 안에서 처리한다
  useEffect(() => {
    if (screen === 'LOGIN' || screen === 'PASSWORD_RESET') return undefined
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goLogin()
      return true
    })
    return () => sub.remove()
  }, [screen])

  const afterLogin = (next) => {
    if (next.step === 'TERMS') setScreen('TERMS')
    else onFinish(next)
  }

  switch (screen) {
    case 'EMAIL_LOGIN':
      return (
        <EmailLoginScreen
          initialEmail={emailLogin.email}
          notice={emailLogin.notice}
          onBack={goLogin}
          onSignup={() => setScreen('SIGNUP')}
          onForgot={(email) => {
            setEmailLogin({ email, notice: null })
            setScreen('PASSWORD_RESET')
          }}
          onDone={afterLogin}
        />
      )
    case 'PASSWORD_RESET':
      return (
        <PasswordResetFlow
          initialEmail={emailLogin.email}
          onCancel={goEmailLogin}
          onDone={(email) => goEmailLogin(email, '비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요')}
        />
      )
    case 'SIGNUP':
      return <SignupScreen onBack={goLogin} onDone={() => onFinish({ step: 'START_DATE' })} />
    case 'TERMS':
      return <TermsScreen provider={provider} onBack={goLogin} onDone={afterLogin} />
    default:
      return (
        <LoginScreen
          onSocialDone={(p, next) => {
            setProvider(p)
            afterLogin(next)
          }}
          onEmailLogin={() => goEmailLogin()}
          onSignup={() => setScreen('SIGNUP')}
        />
      )
  }
}
