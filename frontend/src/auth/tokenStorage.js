import * as SecureStore from 'expo-secure-store'
import { clearWaiting } from './waitingMark.js'

// 로그인 토큰을 폰의 안전한 저장소(iOS 키체인, 안드로이드 Keystore)에 둔다.
// 매번 저장소를 읽지 않도록 한 번 읽은 값은 메모리에 들고 있는다.

const KEY = 'dool.accessToken'

let cached // undefined = 아직 안 읽음, null = 저장된 토큰 없음

/** @returns {Promise<string|null>} 저장된 토큰. 없거나 읽지 못하면 null */
export async function loadToken() {
  if (cached !== undefined) return cached
  try {
    cached = await SecureStore.getItemAsync(KEY)
  } catch {
    cached = null
  }
  return cached
}

export async function saveToken(token) {
  cached = token
  await SecureStore.setItemAsync(KEY, token)
}

/** 로그아웃·탈퇴·토큰 만료 때 지운다. 다음 사람에게 남지 않게 기다리던 표시도 같이 지운다 */
export async function clearToken() {
  cached = null
  await clearWaiting()
  await SecureStore.deleteItemAsync(KEY)
}
