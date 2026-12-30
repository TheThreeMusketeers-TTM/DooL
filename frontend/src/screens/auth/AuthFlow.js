import { useEffect, useState } from 'react'
import { BackHandler } from 'react-native'
import EmailLoginScreen from './EmailLoginScreen.js'
import LoginScreen from './LoginScreen.js'
import SignupScreen from './SignupScreen.js'
import TermsScreen from './TermsScreen.js'

// 로그인·가입 화면 묶음. 화면 이동 라이브러리가 정해지기 전이라 이 안에서 상태로 화면을 바꾼다.
// 로그인이 끝나면 onFinish로 다음에 갈 곳만 알려 준다. 그 화면으로 보내는 건 App.js(또는 나중의 내비게이터) 몫이다.
//
//   로그인 ─ 소셜(처음 가입) ─▶ 약관 동의 ─▶ onFinish
//          ├ 이메일로 로그인 ───────────▶ onFinish
//          └ 이메일로 가입하기 ─────────▶ onFinish(사귄 날짜)

/**
 * @param {'LOGIN'|'TERMS'} props.initialScreen 처음 보여 줄 화면. 약관 동의 전에 앱을 껐다 켠 사람은 TERMS부터
 * @param {string} props.initialProvider TERMS부터 시작할 때 가입한 방법
 * @param {(next: import('../../api/auth.js').Next) => void} props.onFinish 로그인 완료. 다음에 갈 곳
 */
export default function AuthFlow({ initialScreen = 'LOGIN', initialProvider = null, onFinish }) {
  const [screen, setScreen] = useState(initialScreen) // LOGIN | EMAIL_LOGIN | SIGNUP | TERMS
  const [provider, setProvider] = useState(initialProvider) // 약관 화면 안내용

  const goLogin = () => setScreen('LOGIN')

  // 안드로이드 뒤로 버튼: 첫 화면이 아니면 첫 화면으로
  useEffect(() => {
    if (screen === 'LOGIN') return undefined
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
      return <EmailLoginScreen onBack={goLogin} onSignup={() => setScreen('SIGNUP')} onDone={afterLogin} />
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
          onEmailLogin={() => setScreen('EMAIL_LOGIN')}
          onSignup={() => setScreen('SIGNUP')}
        />
      )
  }
}
