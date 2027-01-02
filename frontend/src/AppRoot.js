import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { hasServer } from './api/client.js'
import { DEFAULT_COUPLE, findStart, loadSplashCouple } from './auth/startStep.js'
import { clearToken } from './auth/tokenStorage.js'
import { clearWaiting, saveWaiting } from './auth/waitingMark.js'
import AuthFlow from './screens/auth/AuthFlow.js'
import { authErrorMessage } from './screens/auth/authMessages.js'
import HomeScreen from './screens/home/HomeScreen.js'
import { HOME_MOCK } from './screens/home/homeMock.js'
import CharacterScreen from './screens/onboarding/CharacterScreen.js'
import ConnectedScreen from './screens/onboarding/ConnectedScreen.js'
import CoupleFlow from './screens/onboarding/CoupleFlow.js'
import DisconnectedScreen from './screens/onboarding/DisconnectedScreen.js'
import StartDateScreen from './screens/onboarding/StartDateScreen.js'
import RecordScreen from './screens/record/RecordScreen.js'
import SplashScreen from './screens/splash/SplashScreen.js'

// 앱의 첫 화면을 고른다. 화면 이동 라이브러리가 정해지기 전이라 상태값(step)으로 화면만 바꾼다.
//
//   스플래시 ─▶ 로그인·약관(AuthFlow) ─▶ 사귄 날짜 ─▶ 커플 연결(연결 대기) ─▶ 연결 완료 ─▶ 캐릭터 만들기 ─▶ 홈
//            └ 이미 끝난 단계는 건너뛴다 (api/auth.js nextStep)
// 연결 전 화면에서 가입을 취소하거나 탈퇴하면, 또는 사귄 날짜에서 뒤로 가면(로그아웃만) 로그인으로 간다.
// 짝꿍이 탈퇴하면 연결 끊김 화면을 거쳐 사귄 날짜부터 다시 시작한다. 새 짝꿍을 기다리는 중이면 앱을 다시 켜도 연결 대기로 간다.

const SPLASH_MIN_MS = 1500 // 확인이 빨리 끝나도 화면에 보인 뒤 이만큼은 보여 준다
const SHOWN_FALLBACK_MS = 3000 // 보였다는 신호가 오지 않아도 스플래시에 갇히지 않게 한다
// 개발 확인용: .env.local에 EXPO_PUBLIC_SPLASH_HOLD=1을 넣으면 화면을 누를 때까지 스플래시에 멈춰 있는다
const SPLASH_HOLD = __DEV__ && process.env.EXPO_PUBLIC_SPLASH_HOLD === '1'
const COUPLE_WAIT_MS = 800 // 꾸민 캐릭터가 이보다 늦으면 기본 캐릭터로 보여 준다

// 홈은 서버에서 이름을 못 받으면 처음 값을 그대로 보여 준다. 캐릭터를 아직 안 만들었을 때 가짜 이름이 뜨지 않게 한다
const FIRST_HOME = hasServer ? { ...HOME_MOCK, me: { ...HOME_MOCK.me, name: '나' }, partner: { ...HOME_MOCK.partner, name: '짝꿍' } } : HOME_MOCK

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** @param {boolean} props.fontsReady 폰트를 다 불러왔는지. 그 전에는 스플래시에 머문다 */
export default function AppRoot({ fontsReady }) {
  const [start, setStart] = useState(null) // 앱을 켰거나 로그인했을 때 갈 곳과 내 정보. null이면 아직 확인하는 중
  const [moved, setMoved] = useState(null) // 그다음에 옮겨 간 곳
  const [startDate, setStartDate] = useState(undefined) // 연결 전에 정한 사귄 날. 안 정했으면 null이나 undefined
  const [shown, setShown] = useState(false) // 스플래시가 화면에 보이기 시작했는지
  const [waited, setWaited] = useState(false) // 보인 뒤 최소 시간이 지났는지
  const [held, setHeld] = useState(SPLASH_HOLD)
  const [couple, setCouple] = useState(null)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  const step = moved ?? start?.step

  // 서버가 알려 준 단계로 간다
  const enter = (next) => {
    setStart(next)
    setStartDate(next.startDate)
    setMoved(null)
  }

  useEffect(() => {
    let current = true
    // 먼저 온 쪽만 쓴다. 기본 캐릭터가 나온 뒤에 갑자기 바뀌지 않게 한다
    Promise.race([loadSplashCouple(), sleep(COUPLE_WAIT_MS).then(() => DEFAULT_COUPLE)]).then((next) => current && setCouple((prev) => prev ?? next))
    findStart()
      .then((next) => current && enter(next))
      .catch((e) => current && setError(authErrorMessage(e)))
    return () => {
      current = false
    }
  }, [attempt])

  useEffect(() => {
    const timer = shown ? setTimeout(() => setWaited(true), SPLASH_MIN_MS) : setTimeout(() => setShown(true), SHOWN_FALLBACK_MS)
    return () => clearTimeout(timer)
  }, [shown])

  // 연결된 뒤에 앱으로 돌아오면 그 사이 짝꿍이 탈퇴했는지 확인한다. 연결이 끊겼으면 연결 끊김 화면으로 간다
  useEffect(() => {
    if (!hasServer || (step !== 'HOME' && step !== 'CHARACTER')) return undefined
    let current = true
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return
      findStart()
        .then((next) => current && next.step !== step && enter(next))
        .catch(() => {}) // 확인하지 못하면 지금 화면에 둔다
    })
    return () => {
      current = false
      sub.remove()
    }
  }, [step])

  const retry = () => {
    setError(null)
    setAttempt((n) => n + 1)
  }

  // 저장된 토큰을 지우고 로그인 화면으로. 다음에 앱을 켜도 로그인부터 시작한다
  const logout = async () => {
    await clearToken().catch(() => {})
    enter({ step: 'LOGIN' })
  }

  const connected = () => {
    clearWaiting()
    setMoved('CONNECTED')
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

  const returning = Boolean(start.returning) // 짝꿍이 탈퇴해서 혼자 남은 사람
  const hasCharacter = Boolean(start.hasCharacter)

  switch (step) {
    case 'LOGIN':
    case 'TERMS':
      return <AuthFlow initialScreen={step} initialProvider={start.provider} onFinish={enter} />
    case 'DISCONNECTED':
      return <DisconnectedScreen onRestart={() => setMoved('START_DATE')} onCanceled={logout} onConnected={connected} />
    case 'START_DATE':
      return (
        <StartDateScreen
          initial={startDate}
          returning={returning}
          onDone={(date) => {
            setStartDate(date)
            setMoved('COUPLE')
          }}
          onBack={logout}
          onCanceled={logout}
          onConnected={connected}
        />
      )
    case 'COUPLE':
    case 'WAITING':
      return (
        <CoupleFlow
          waiting={step === 'WAITING'}
          returning={returning}
          hasCharacter={hasCharacter}
          onBack={() => {
            clearWaiting()
            setMoved('START_DATE')
          }}
          onWait={() => {
            if (returning) saveWaiting()
            setMoved('WAITING')
          }}
          onCanceled={logout}
          onConnected={connected}
        />
      )
    // 연결된 순간에만 보여 준다. 앱을 다시 켜면 캐릭터 만들기나 홈으로 간다
    case 'CONNECTED':
      return <ConnectedScreen hasCharacter={hasCharacter} startDate={startDate} onDone={() => setMoved(hasCharacter ? 'HOME' : 'CHARACTER')} />
    case 'CHARACTER':
      return <CharacterScreen onDone={() => setMoved('HOME')} />
    // 서버 없이 기록 화면부터 열어 확인할 때만 온다. 평소에는 홈의 기록 탭으로 연다 (EXPO_PUBLIC_FAKE_STEP=RECORD)
    case 'RECORD':
      return <RecordScreen onClose={() => setMoved('HOME')} />
    default:
      return <HomeScreen initialHome={FIRST_HOME} onLogout={logout} />
  }
}
