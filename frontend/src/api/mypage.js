import { hasServer, request } from './client.js'

// 마이페이지 API 클라이언트 (DL-85).
// 서버 주소(EXPO_PUBLIC_API_URL)가 없으면 기존 목 데이터로 안전하게 폴백한다.

const FAKE_DELAY_MS = 220
const wait = () => new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS))

/**
 * 마이페이지 상단 요약 조회 (GET /api/mypage).
 * 서버 주소가 없으면 null을 반환해 기존 props/목 데이터를 유지한다.
 */
export async function fetchMypageSummary() {
  if (!hasServer) return null
  return request('GET', '/api/mypage')
}

/** 내 애칭 수정 (PATCH /api/mypage/profile) */
export async function updateMyProfile({ nickname }) {
  const trimmed = String(nickname ?? '').trim()
  if (!hasServer) {
    await wait()
    return { nickname: trimmed }
  }
  return request('PATCH', '/api/mypage/profile', { nickname: trimmed })
}

/** 마이페이지 API 오류 코드를 쉬운 한국어 문구로 바꾼다 */
export function mypageErrorMessage(
  error,
  fallback = '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
) {
  switch (error?.code) {
    case 'NETWORK':
      return '서버와 연결할 수 없어요. 네트워크를 확인해 주세요.'
    case 'UNAUTHORIZED':
    case 'INVALID_TOKEN':
    case 'EXPIRED_TOKEN':
      return '로그인이 만료되었어요. 다시 로그인해 주세요.'
    case 'INVALID_WITHDRAW_CONFIRM':
      return '"탈퇴합니다"를 정확히 입력해 주세요.'
    case 'INVALID_IMAGE_URL':
    case 'FILE_TOO_LARGE':
    case 'UNSUPPORTED_FILE_TYPE':
    case 'FILE_UPLOAD_FAILED':
      return '표지 사진을 올리지 못했어요. 다른 사진으로 다시 시도해 주세요.'
    case 'QNA_BOOK_NOT_FOUND':
      return '해당 연도의 문답 책을 찾을 수 없어요.'
    case 'INVALID_INPUT':
      return '입력 내용을 다시 확인해 주세요.'
    default:
      return fallback
  }
}
