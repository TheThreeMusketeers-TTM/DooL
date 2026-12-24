import { loadToken } from '../auth/tokenStorage.js'

// 서버 호출 공통. 주소(EXPO_PUBLIC_API_URL)가 없으면 각 api 파일은 앱 안의 가짜 데이터로 동작한다.
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '')
// 로그인해서 저장한 토큰을 붙인다. 아직 로그인하지 않았으면 .env.local의 개발용 토큰을 쓴다
const DEV_TOKEN = process.env.EXPO_PUBLIC_DEV_TOKEN
const TIMEOUT_MS = 8000

export const hasServer = Boolean(API_URL)

export class ApiError extends Error {
  /** @param {string} code 서버의 에러 코드. 연결하지 못했으면 'NETWORK' */
  constructor(code, status = 0) {
    super(code)
    this.code = code
    this.status = status
  }
}

export async function request(method, path, body) {
  const token = (await loadToken()) ?? DEV_TOKEN
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) throw new ApiError(data?.code ?? 'UNKNOWN', response.status)
    return data
  } catch (e) {
    if (e instanceof ApiError) throw e
    throw new ApiError('NETWORK')
  } finally {
    clearTimeout(timer)
  }
}
