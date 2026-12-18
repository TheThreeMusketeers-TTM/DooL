// 커플 정보 저장. 디데이 수정 API(DL-11)가 생기기 전까지는 서버에 보내지 않고 성공한 것처럼 돌려준다.
// API가 생기면 이 함수 안만 실제 요청으로 바꾼다. 화면은 실패하면 throw된 오류로 안내 문구를 띄운다.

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
  // TODO(DL-11): PATCH /api/couples/me { startedOn, ddayTitle } — couples 테이블에 디데이 이름 칸이 필요하다
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))
  return { ...changes }
}
