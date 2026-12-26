import { useEffect, useState } from 'react'
import { DEFAULT_COUPLE, findStart, loadSplashCouple } from './auth/startStep.js'
import { clearToken } from './auth/tokenStorage.js'
import AuthFlow from './screens/auth/AuthFlow.js'
import { authErrorMessage } from './screens/auth/authMessages.js'
import HomeScreen from './screens/home/HomeScreen.js'
import CharacterScreen from './screens/onboarding/CharacterScreen.js'
import ConnectedScreen from './screens/onboarding/ConnectedScreen.js'
import CoupleFlow from './screens/onboarding/CoupleFlow.js'
import StartDateScreen from './screens/onboarding/StartDateScreen.js'
import RecordScreen from './screens/record/RecordScreen.js'
import SplashScreen from './screens/splash/SplashScreen.js'

// 앱의 첫 화면을 고른다. 화면 이동 라이브러리가 정해지기 전이라 상태값(step)으로 화면만 바꾼다.
//
//   스플래시 ─▶ 로그인·약관(AuthFlow) ─▶ 캐릭터 만들기 ─▶ 사귄 날짜 ─▶ 커플 연결(연결 대기) ─▶ 연결 완료 ─▶ 홈
//            └ 이미 끝난 단계는 건너뛴다 (auth/startStep.js)
// 사귄 날짜는 캐릭터를 만든 직후에만 보여 준다. 정했는지 서버에서 알 수 없어서, 앱을 다시 켜면 커플 연결로 간다.

const SPLASH_MIN_MS = 1500 // 확인이 빨리 끝나도 화면에 보인 뒤 이만큼은 보여 준다
const SHOWN_FALLBACK_MS = 3000 // 보였다는 신호가 오지 않아도 스플래시에 갇히지 않게 한다
// 개발 확인용: .env.local에 EXPO_PUBLIC_SPLASH_HOLD=1을 넣으면 화면을 누를 때까지 스플래시에 멈춰 있는다
const SPLASH_HOLD = __DEV__ && process.env.EXPO_PUBLIC_SPLASH_HOLD === '1'
const COUPLE_WAIT_MS = 800 // 꾸민 캐릭터가 이보다 늦으면 기본 캐릭터로 보여 준다

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** @param {boolean} props.fontsReady 폰트를 다 불러왔는지. 그 전에는 스플래시에 머문다 */
export default function AppRoot({ fontsReady }) {
  const [start, setStart] = useState(null) // 처음 갈 곳. null이면 아직 확인하는 중
  const [moved, setMoved] = useState(null) // 첫 화면 다음에 옮겨 간 곳
  const [character, setCharacter] = useState(null) // 방금 만든 캐릭터. 사귄 날짜에서 뒤로 가면 다시 보여 준다
  const [startDate, setStartDate] = useState(undefined) // 사귄 날짜에서 정한 날. 나중에 정하면 null, 그 화면을 거치지 않았으면 undefined
  const [shown, setShown] = useState(false) // 스플래시가 화면에 보이기 시작했는지
  const [waited, setWaited] = useState(false) // 보인 뒤 최소 시간이 지났는지
  const [held, setHeld] = useState(SPLASH_HOLD)
  const [couple, setCouple] = useState(null)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    // 먼저 온 쪽만 쓴다. 기본 캐릭터가 나온 뒤에 갑자기 바뀌지 않게 한다
    Promise.race([loadSplashCouple(), sleep(COUPLE_WAIT_MS).then(() => DEFAULT_COUPLE)]).then((next) => current && setCouple((prev) => prev ?? next))
    findStart()
      .then((next) => current && setStart(next))
      .catch((e) => current && setError(authErrorMessage(e)))
    return () => {
      current = false
    }
  }, [attempt])

  useEffect(() => {
    const timer = shown ? setTimeout(() => setWaited(true), SPLASH_MIN_MS) : setTimeout(() => setShown(true), SHOWN_FALLBACK_MS)
    return () => clearTimeout(timer)
  }, [shown])

  const retry = () => {
    setError(null)
    setAttempt((n) => n + 1)
  }

  // 저장된 토큰을 지우고 로그인 화면으로. 다음에 앱을 켜도 로그인부터 시작한다
  const logout = async () => {
    await clearToken().catch(() => {})
    setCharacter(null)
    setStartDate(undefined)
    setMoved('LOGIN')
  }

  if (!start || !waited || !fontsReady || held) {
    return (
      <SplashScreen
        couple={couple}
        error={fontsReady ? error : null}
        onRetry={retry}
        onShown={() => setShown(true)}
        onPress={held ? () => setHeld(false) : undefined}
      />
    )
  }

  const step = moved ?? start.step

  switch (step) {
    case 'LOGIN':
    case 'TERMS':
      return <AuthFlow initialScreen={step} initialProvider={start.provider} onFinish={setMoved} />
    case 'CHARACTER':
      return (
        <CharacterScreen
          initial={character}
          onBack={logout}
          onDone={(made) => {
            setCharacter(made)
            setMoved('START_DATE')
          }}
        />
      )
    case 'START_DATE':
      return (
        <StartDateScreen
          initial={startDate}
          onBack={() => setMoved('CHARACTER')}
          onDone={(date) => {
            setStartDate(date)
            setMoved('COUPLE')
          }}
        />
      )
    case 'COUPLE':
    case 'WAITING':
      return (
        <CoupleFlow
          waiting={step === 'WAITING'}
          look={character?.look}
          // 사귄 날짜에서 왔으면 그리로, 앱을 다시 켜거나 로그인해서 왔으면 로그인 화면으로
          onBack={startDate === undefined ? logout : () => setMoved('START_DATE')}
          onWaiting={(on) => setMoved(on ? 'WAITING' : 'COUPLE')}
          onConnected={() => setMoved('CONNECTED')}
        />
      )
    // 연결된 순간에만 보여 준다. 앱을 다시 켜면 바로 홈으로 간다
    case 'CONNECTED':
      return <ConnectedScreen made={character} startDate={startDate} onDone={() => setMoved('HOME')} />
    // 서버 없이 기록 화면부터 열어 확인할 때만 온다. 평소에는 홈의 기록 탭으로 연다 (EXPO_PUBLIC_FAKE_STEP=RECORD)
    case 'RECORD':
      return <RecordScreen onClose={() => setMoved('HOME')} />
    default:
      return <HomeScreen onLogout={logout} />
  }
}
