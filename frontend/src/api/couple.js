import { hasServer, request } from './client.js'

// 커플 정보 저장. 서버 주소가 없으면 서버에 보내지 않고 성공한 것처럼 돌려준다.
// 화면은 실패하면 throw된 오류로 안내 문구를 띄운다.

const FAKE_DELAY_MS = 400

export const DDAY_TITLE_MAX = 20

/**
 * 디데이 수정. 바뀐 값만 넘긴다.
 * @param {{ startedOn?: string, ddayTitle?: string|null }} changes
 *   startedOn: 사귄 날 'YYYY-MM-DD'
 *   ddayTitle: 디데이 이름(자유 형식). null이면 기본 이름('내 이름 ♥ 상대 이름')을 쓴다
 * @returns {Promise<{ startedOn?: string, ddayTitle?: string|null }>} 저장된 값
 */
export async function updateDday(changes) {
  if (hasServer) {
    const { startedOn, ddayTitle } = changes
    // 서버는 보내지 않은 값(null)을 그대로 두고, 빈 문자열이면 이름을 지운다
    const saved = await request('PATCH', '/api/couples/me', {
      ...(startedOn && { startDate: startedOn }),
      ...(ddayTitle !== undefined && { ddayTitle: ddayTitle ?? '' }),
    })
    return { startedOn: saved.startDate, ddayTitle: saved.ddayTitle }
  }
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
  return { ...changes }
}
