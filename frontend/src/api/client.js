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

const UPLOAD_TIMEOUT_MS = 60_000

/** 서버가 준 파일 주소를 화면에서 열 수 있는 주소로. '/files/...'면 앞에 서버 주소를 붙이고 나머지는 그대로 둔다 */
export const fileUrl = (url) => (url?.startsWith('/') ? `${API_URL}${url}` : url)

/**
 * 폰에 있는 파일 하나를 올린다 (POST, multipart의 file 칸). Expo의 fetch는 폰 파일 주소(uri)를 보내지 못해 XMLHttpRequest를 쓴다.
 * 실패: 서버의 에러 코드, 연결하지 못했거나 60초가 넘으면 'NETWORK', signal로 멈추면 'CANCELED'
 * @param {string} path 예: '/api/files/images'
 * @param {{ uri: string, name: string, type: string }} file
 * @param {{ onProgress?: (ratio: number) => void, signal?: AbortSignal }} [options] onProgress는 보낸 만큼 0~1
 */
export async function upload(path, file, { onProgress, signal } = {}) {
  const token = (await loadToken()) ?? DEV_TOKEN
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const finish = (settle, value) => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', cancel)
      settle(value)
    }
    const stop = (code) => {
      finish(reject, new ApiError(code))
      xhr.abort()
    }
    const cancel = () => stop('CANCELED')
    const timer = setTimeout(() => stop('NETWORK'), UPLOAD_TIMEOUT_MS)
    if (signal?.aborted) {
      cancel()
      return
    }
    signal?.addEventListener('abort', cancel)

    xhr.upload.onprogress = (e) => e.total > 0 && onProgress?.(Math.min(1, e.loaded / e.total))
    xhr.onerror = () => finish(reject, new ApiError('NETWORK'))
    xhr.onload = () => {
      let data = null
      try {
        data = JSON.parse(xhr.responseText)
      } catch {
        // 본문이 JSON이 아니면 상태 코드만 본다
      }
      if (xhr.status >= 200 && xhr.status < 300) finish(resolve, data)
      else finish(reject, new ApiError(data?.code ?? 'UNKNOWN', xhr.status))
    }
    xhr.open('POST', `${API_URL}${path}`)
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    const form = new FormData()
    form.append('file', file)
    xhr.send(form)
  })
}
