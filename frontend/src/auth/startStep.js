import { fakeStart, getMe, nextOf } from '../api/auth.js'
import { hasServer, request } from '../api/client.js'
import { clearToken, loadToken } from './tokenStorage.js'
import { clearWaiting, loadWaiting } from './waitingMark.js'

// 앱을 켰을 때 처음 갈 화면과 스플래시에 그릴 캐릭터를 정한다 (DL-34)

const DEV_TOKEN = process.env.EXPO_PUBLIC_DEV_TOKEN

const canAskServer = async () => hasServer && Boolean((await loadToken()) ?? DEV_TOKEN)

/**
 * 저장된 토큰(없으면 개발용 토큰)으로 내 정보를 받아 첫 화면을 정한다.
 * 토큰이 없거나 만료됐거나 없는 회원이면 로그인. 서버에 연결하지 못하면 토큰은 그대로 두고 오류를 던진다.
 * @returns {Promise<import('../api/auth.js').Next & { provider?: 'kakao'|'naver'|'google'|'email' }>}
 */
export async function findStart() {
  if (!hasServer) return { ...fakeStart(await loadWaiting()), provider: 'kakao' }
  if (!(await canAskServer())) return { step: 'LOGIN' }
  try {
    const me = await getMe()
    // 앱이 꺼진 사이 연결됐으면 기다리던 표시를 지운다. 남겨 두면 이 짝꿍이 탈퇴했을 때 연결 대기로 잘못 간다
    if (me.connected) await clearWaiting()
    return { ...nextOf(me, await loadWaiting()), provider: me.provider.toLowerCase() }
  } catch (e) {
    if (e.status !== 401 && e.code !== 'USER_NOT_FOUND') throw e
    await clearToken().catch(() => {})
    return { step: 'LOGIN' }
  }
}

// 처음 온 사람, 또는 꾸민 캐릭터를 불러오지 못했을 때
const DEFAULT_LOOKS = {
  FEMALE: { parts: { body: 'FEMALE', hair: 'LONG', outfit: 'TEE_FEMALE', bottom: 'SKIRT' }, colors: { hairColor: '#794B36', outfitColor: '#FFFFFF' } },
  MALE: { parts: { body: 'MALE', hair: 'SHORT', outfit: 'TEE_MALE', bottom: 'PANTS' }, colors: { hairColor: '#6E4533', outfitColor: '#FFFFFF' } },
}
export const DEFAULT_COUPLE = { me: DEFAULT_LOOKS.FEMALE, partner: DEFAULT_LOOKS.MALE }

const getLook = (who) => request('GET', `/api/characters/${who}`).catch(() => null)

/** 내가 꾸민 캐릭터 { parts, colors }. 못 받으면 기본 캐릭터 */
export async function loadMyLook() {
  return ((await canAskServer()) && (await getLook('me'))) || DEFAULT_COUPLE.me
}

/**
 * 스플래시에 그릴 두 사람. 로그인한 사람은 직접 꾸민 캐릭터, 못 받은 쪽은 기본 캐릭터.
 * @returns {Promise<{ me: object, partner: object }>} 각각 { parts, colors }
 */
export async function loadSplashCouple() {
  if (!(await canAskServer())) return DEFAULT_COUPLE
  const [mine, partners] = await Promise.all([getLook('me'), getLook('partner')])
  const me = mine ?? DEFAULT_COUPLE.me
  // 짝꿍이 아직 없으면 나와 다른 기본 캐릭터를 세운다
  return { me, partner: partners ?? (me.parts.body === 'MALE' ? DEFAULT_LOOKS.FEMALE : DEFAULT_LOOKS.MALE) }
}
