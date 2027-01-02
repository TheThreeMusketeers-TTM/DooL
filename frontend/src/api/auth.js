import { saveToken } from '../auth/tokenStorage.js'
import { ApiError, hasServer, request } from './client.js'

// 로그인·가입 (DL-32·33 API). 로그인에 성공하면 토큰을 저장해 두고, 이후 요청에는 client.js가 붙인다.
// 서버 주소가 없으면 가짜로 동작한다. 화면 확인용으로 taken@dool.app은 이미 가입된 이메일,
// 비밀번호 wrong1234는 로그인 실패로 돌려준다.
// 비밀번호 찾기는 limit@dool.app이면 재전송 제한, 코드 000000은 틀림(5번이면 잠김), 111111은 시간 지남,
// 새 비밀번호 expired123은 처음부터 다시. 나머지 숫자 6자리는 모두 맞는 코드다.

const FAKE_DELAY_MS = 400
const wait = () => new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
const FAKE_TAKEN_EMAIL = 'taken@dool.app'
const FAKE_WRONG_PASSWORD = 'wrong1234'
const FAKE_LIMIT_EMAIL = 'limit@dool.app'
const FAKE_WRONG_CODE = '000000'
const FAKE_EXPIRED_CODE = '111111'
const FAKE_EXPIRED_PASSWORD = 'expired123'
// 가짜 모드에서 앱을 켰을 때 첫 화면. 다른 화면을 보려면 .env.local에 EXPO_PUBLIC_FAKE_STEP을 적는다
const STEPS = ['LOGIN', 'TERMS', 'CHARACTER', 'START_DATE', 'COUPLE', 'WAITING', 'CONNECTED', 'HOME', 'RECORD', 'RETURNED']
const FAKE_STEP = STEPS.find((step) => step === process.env.EXPO_PUBLIC_FAKE_STEP) ?? 'HOME'
// 가짜 모드에서 로그인한 사람: 방금 가입해서 사귄 날도 커플도 캐릭터도 없다.
// RETURNED면 짝꿍이 탈퇴해서 연결 끊김 화면부터 다시 시작하는 사람이다
const FAKE_ME = { termsAgreed: true, hasCharacter: false, connected: false, startDate: null, partnerLeft: FAKE_STEP === 'RETURNED' }

/**
 * 가짜 모드에서 앱을 켰을 때 갈 곳
 * @param {boolean} waiting 새 짝꿍을 기다리는 중이었는지 (RETURNED에서만 쓴다)
 * @returns {Next}
 */
export const fakeStart = (waiting) => (FAKE_STEP === 'RETURNED' ? nextOf(FAKE_ME, waiting) : { step: FAKE_STEP })

export const PROVIDER_LABELS = { kakao: '카카오', naver: '네이버', google: 'Google' }

/** 서버와 같은 규칙: 앞뒤 공백을 지우고 소문자로 */
export const normalizeEmail = (email) => email.trim().toLowerCase()

export const isEmailFormat = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email))

/** 서버와 같은 규칙: 영문과 숫자를 섞어 8자 이상 */
export const isPasswordFormat = (password) => password.length >= 8 && /[A-Za-z]/.test(password) && /[0-9]/.test(password)

/**
 * 짝꿍이 탈퇴해서 혼자 남은 사람인지.
 * 캐릭터는 연결된 뒤에 만들므로, partnerLeft가 없어도 연결 전인데 캐릭터가 있으면 혼자 남은 사람이다
 * (서버가 탈퇴할 때 partnerLeft를 남기기 전에 짝꿍이 탈퇴한 경우).
 */
const isLeftAlone = (me) => !me.connected && Boolean(me.partnerLeft || me.hasCharacter)

/**
 * 로그인한 뒤 갈 곳. 약관 → 사귄 날짜 → 커플 연결 → 캐릭터 → 홈 순서로 안 끝난 것부터.
 * 짝꿍이 탈퇴해서 혼자 남은 사람은 연결 끊김부터 보여 준다. 새 짝꿍을 기다리던 중이면 연결 대기로 간다.
 * @param {{ termsAgreed: boolean, hasCharacter: boolean, connected: boolean, startDate?: string|null, partnerLeft?: boolean }} me GET /api/users/me
 *   startDate는 연결 전에 저장한 사귄 날
 * @param {boolean} [waiting] 새 짝꿍을 기다리는 중인지 (auth/waitingMark.js)
 * @returns {'TERMS'|'DISCONNECTED'|'START_DATE'|'COUPLE'|'WAITING'|'CHARACTER'|'HOME'}
 */
export function nextStep(me, waiting = false) {
  if (!me.termsAgreed) return 'TERMS'
  if (isLeftAlone(me)) return waiting ? 'WAITING' : 'DISCONNECTED'
  if (!me.connected) return me.startDate ? 'COUPLE' : 'START_DATE'
  if (!me.hasCharacter) return 'CHARACTER'
  return 'HOME'
}

/**
 * 다음에 갈 곳과 그 화면들이 쓸 내 정보
 * @typedef {{ step: 'LOGIN'|'TERMS'|'DISCONNECTED'|'START_DATE'|'COUPLE'|'WAITING'|'CHARACTER'|'HOME', startDate?: string|null, hasCharacter?: boolean, returning?: boolean }} Next
 *   returning은 짝꿍이 탈퇴해서 혼자 남은 사람인지
 * @returns {Next}
 */
export const nextOf = (me, waiting = false) => ({
  step: nextStep(me, waiting),
  startDate: me.startDate,
  hasCharacter: me.hasCharacter,
  returning: isLeftAlone(me),
})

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

let fakeResetFails = 0 // 가짜 모드에서 이번 코드를 틀린 횟수

/**
 * 비밀번호 찾기 인증 코드 보내기 (DL-111 API). 가입하지 않은 이메일이어도 똑같이 성공한다.
 * 실패: RESET_CODE_SEND_LIMIT(60초 안에 다시 또는 하루 5번 넘음), MAIL_NOT_CONFIGURED, NETWORK
 */
export async function requestResetCode(email) {
  const normalized = normalizeEmail(email)
  if (hasServer) {
    await request('POST', '/api/auth/password-reset/code', { email: normalized })
    return
  }
  await wait()
  if (normalized === FAKE_LIMIT_EMAIL) throw new ApiError('RESET_CODE_SEND_LIMIT', 429)
  fakeResetFails = 0
}

/**
 * 인증 코드 확인. 실패: INVALID_RESET_CODE, RESET_CODE_EXPIRED, RESET_CODE_LOCKED(5번 틀림), NETWORK
 * @returns {Promise<string>} 새 비밀번호를 저장할 때 한 번 쓰는 토큰 (10분). 로그인 토큰이 아니라서 저장하지 않는다
 */
export async function verifyResetCode(email, code) {
  if (hasServer) {
    const { resetToken } = await request('POST', '/api/auth/password-reset/verify', { email: normalizeEmail(email), code })
    return resetToken
  }
  await wait()
  if (code === FAKE_WRONG_CODE) fakeResetFails += 1
  if (fakeResetFails >= 5) throw new ApiError('RESET_CODE_LOCKED', 429)
  if (code === FAKE_WRONG_CODE) throw new ApiError('INVALID_RESET_CODE', 400)
  if (code === FAKE_EXPIRED_CODE) throw new ApiError('RESET_CODE_EXPIRED', 400)
  return 'fake-reset-token'
}

/** 새 비밀번호 저장. 로그인은 되지 않는다. 실패: INVALID_RESET_TOKEN(처음부터 다시), INVALID_PASSWORD_FORMAT, NETWORK */
export async function resetPassword(resetToken, newPassword) {
  if (hasServer) {
    await request('POST', '/api/auth/password-reset', { resetToken, newPassword })
    return
  }
  await wait()
  if (newPassword === FAKE_EXPIRED_PASSWORD) throw new ApiError('INVALID_RESET_TOKEN', 400)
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
