import { saveToken } from '../auth/tokenStorage.js'
import { ApiError, hasServer, request } from './client.js'

// 로그인·가입 (DL-32·33 API). 로그인에 성공하면 토큰을 저장해 두고, 이후 요청에는 client.js가 붙인다.
// 서버 주소가 없으면 가짜로 동작한다. 화면 확인용으로 taken@dool.app은 이미 가입된 이메일,
// 비밀번호 wrong1234는 로그인 실패로 돌려준다.

const FAKE_DELAY_MS = 400
const wait = () => new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
const FAKE_TAKEN_EMAIL = 'taken@dool.app'
const FAKE_WRONG_PASSWORD = 'wrong1234'
// 가짜 모드에서 앱을 켰을 때 첫 화면. 다른 화면을 보려면 .env.local에 EXPO_PUBLIC_FAKE_STEP을 적는다
const STEPS = ['LOGIN', 'TERMS', 'CHARACTER', 'START_DATE', 'COUPLE', 'WAITING', 'CONNECTED', 'HOME', 'RECORD', 'RETURNED']
const FAKE_STEP = STEPS.find((step) => step === process.env.EXPO_PUBLIC_FAKE_STEP) ?? 'HOME'
// RETURNED: 짝꿍이 탈퇴해서 연결 끊김 화면부터 다시 시작하는 사람
/** @type {Next} */
export const FAKE_START = FAKE_STEP === 'RETURNED' ? { step: 'DISCONNECTED', hasCharacter: true } : { step: FAKE_STEP }
// 가짜 모드에서 로그인한 사람: 방금 가입해서 사귄 날도 커플도 캐릭터도 없다. RETURNED면 캐릭터만 있다
const FAKE_ME = { termsAgreed: true, hasCharacter: FAKE_STEP === 'RETURNED', connected: false, startDate: null }

export const PROVIDER_LABELS = { kakao: '카카오', naver: '네이버', google: 'Google' }

/** 서버와 같은 규칙: 앞뒤 공백을 지우고 소문자로 */
export const normalizeEmail = (email) => email.trim().toLowerCase()

export const isEmailFormat = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email))

/** 서버와 같은 규칙: 영문과 숫자를 섞어 8자 이상 */
export const isPasswordFormat = (password) => password.length >= 8 && /[A-Za-z]/.test(password) && /[0-9]/.test(password)

/**
 * 로그인한 뒤 갈 곳. 약관 → 사귄 날짜 → 커플 연결 → 캐릭터 → 홈 순서로 안 끝난 것부터.
 * 연결 전인데 캐릭터가 있으면 짝꿍이 탈퇴해서 돌아온 사람이라, 사귄 날짜 대신 연결 끊김부터 보여 준다.
 * @param {{ termsAgreed: boolean, hasCharacter: boolean, connected: boolean, startDate?: string|null }} me GET /api/users/me
 *   startDate는 연결 전에 저장한 사귄 날. 서버가 아직 주지 않으면 사귄 날짜부터 다시 묻는다
 * @returns {'TERMS'|'DISCONNECTED'|'START_DATE'|'COUPLE'|'CHARACTER'|'HOME'}
 */
export function nextStep(me) {
  if (!me.termsAgreed) return 'TERMS'
  if (!me.connected) {
    if (me.startDate) return 'COUPLE'
    return me.hasCharacter ? 'DISCONNECTED' : 'START_DATE'
  }
  if (!me.hasCharacter) return 'CHARACTER'
  return 'HOME'
}

/**
 * 다음에 갈 곳과 그 화면들이 쓸 내 정보
 * @typedef {{ step: 'LOGIN'|'TERMS'|'DISCONNECTED'|'START_DATE'|'COUPLE'|'CHARACTER'|'HOME', startDate?: string|null, hasCharacter?: boolean }} Next
 * @returns {Next}
 */
export const nextOf = (me) => ({ step: nextStep(me), startDate: me.startDate, hasCharacter: me.hasCharacter })

/** 내 정보 (가입 단계를 정할 때 쓴다) */
export async function getMe() {
  if (hasServer) return request('GET', '/api/users/me')
  await wait()
  return { ...FAKE_ME }
}

/**
 * 이메일 중복 확인
 * @returns {Promise<boolean>} true면 사용할 수 있다
 */
export async function checkEmail(email) {
  const normalized = normalizeEmail(email)
  if (hasServer) {
    const { available } = await request('GET', `/api/auth/email/check?email=${encodeURIComponent(normalized)}`)
    return available
  }
  await wait()
  return normalized !== FAKE_TAKEN_EMAIL
}

/**
 * 이메일 가입. 가입되면 바로 로그인된다.
 * 실패: EMAIL_ALREADY_EXISTS, INVALID_PASSWORD_FORMAT, REQUIRED_TERMS_NOT_AGREED, NETWORK
 * @param {{ email: string, password: string, agreements: { terms: boolean, privacy: boolean, marketing: boolean } }} form
 */
export async function signupWithEmail({ email, password, agreements }) {
  const normalized = normalizeEmail(email)
  if (hasServer) {
    const { accessToken } = await request('POST', '/api/auth/signup', { email: normalized, password, agreements })
    await saveToken(accessToken)
    return
  }
  await wait()
  if (normalized === FAKE_TAKEN_EMAIL) throw new ApiError('EMAIL_ALREADY_EXISTS', 409)
}

/**
 * 이메일 로그인. 실패: LOGIN_FAILED, NETWORK
 * @returns {Promise<Next>} 다음에 갈 곳
 */
export async function loginWithEmail(email, password) {
  if (hasServer) {
    const { accessToken } = await request('POST', '/api/auth/login', { email: normalizeEmail(email), password })
    await saveToken(accessToken)
    return nextOf(await getMe())
  }
  await wait()
  if (password === FAKE_WRONG_PASSWORD) throw new ApiError('LOGIN_FAILED', 401)
  return nextOf(FAKE_ME)
}

/**
 * 소셜 로그인 (처음이면 자동 가입).
 * 카카오·네이버·구글 SDK로 받은 토큰이 있어야 서버에 보낼 수 있는데, SDK는 앱 키를 받은 뒤에 붙인다.
 * 그 전에는 서버가 있으면 SOCIAL_NOT_READY를 던지고, 가짜 모드에서는 처음 가입한 사람처럼 약관 화면으로 보낸다.
 * @param {'kakao'|'naver'|'google'} provider
 * @param {string} [sdkToken] SDK가 준 토큰 (카카오·네이버 access token, 구글 ID token)
 * @returns {Promise<Next>} 다음에 갈 곳
 */
export async function loginWithSocial(provider, sdkToken) {
  if (hasServer) {
    if (!sdkToken) throw new ApiError('SOCIAL_NOT_READY')
    const result = await request('POST', `/api/auth/social/${provider}`, { token: sdkToken })
    await saveToken(result.accessToken)
    if (!result.termsAgreed) return { step: 'TERMS' }
    return nextOf({ ...(await getMe()), termsAgreed: true })
  }
  await wait()
  return { step: 'TERMS' }
}

/**
 * 소셜 가입 뒤 약관 동의. 필수 2개를 안 고르면 REQUIRED_TERMS_NOT_AGREED
 * @param {{ terms: boolean, privacy: boolean, marketing: boolean }} agreements
 * @returns {Promise<Next>} 다음에 갈 곳
 */
export async function agreeTerms(agreements) {
  if (hasServer) return nextOf(await request('POST', '/api/users/me/agreements', agreements))
  await wait()
  return nextOf(FAKE_ME)
}
