import { fileUrl, hasServer, request, upload } from './client.js'
import { createInitialPetAlbum } from '../screens/mypage/petAlbumData.js'
import { createInitialQnaBooks, normalizeBookCoverUpdate } from '../screens/mypage/qnaBookshelfData.js'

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

/** 서버가 돌려준 책장 요약 항목을 UI 모델로 변환한다 */
export function adaptQnaBookSummary(dto) {
  const rawCoverPhotoUrl = dto?.coverPhotoUrl ?? null
  return {
    id: `book-${dto.year}`,
    year: dto.year,
    status: dto.status,
    title: dto.title,
    subtitle: dto.subtitle ?? '',
    coverColor: dto.paletteKey ?? 'lavender',
    sticker: dto.stickerKey ?? null,
    coverPhotoUrl: rawCoverPhotoUrl ? fileUrl(rawCoverPhotoUrl) : null,
    rawCoverPhotoUrl,
    completedCount: dto.completedCount ?? 0,
    totalTarget: dto.totalTarget ?? 365,
    availableMonths: Array.isArray(dto.availableMonths) ? dto.availableMonths : [],
    entries: Array.isArray(dto.previewEntries)
      ? dto.previewEntries.map((p) => ({
          coupleQuestionId: p.coupleQuestionId,
          no: p.no,
          date: p.date,
          category: p.category,
          type: p.type,
          content: p.content,
        }))
      : [],
    detailLoaded: false,
  }
}

/** 1년 서재 — 연도별 1일 1문답 책장 목록 조회 (GET /api/mypage/qna-books) */
export async function fetchQnaBooks() {
  if (!hasServer) return createInitialQnaBooks()
  const list = await request('GET', '/api/mypage/qna-books')
  return Array.isArray(list) ? list.map(adaptQnaBookSummary) : []
}

/** 서버가 돌려준 책 상세 열람 응답을 QnaBookReaderModal 형식으로 변환한다 */
export function adaptQnaBookDetail(dto) {
  const rawCoverPhotoUrl = dto?.coverPhotoUrl ?? null
  const entries = Array.isArray(dto?.entries)
    ? dto.entries.map((entry) => {
        const myAns = entry.myAnswer
        const partnerAns = entry.partnerAnswer
        const myPhoto = myAns?.photoUrl ? fileUrl(myAns.photoUrl) : null
        const partnerPhoto = partnerAns?.photoUrl ? fileUrl(partnerAns.photoUrl) : null
        return {
          coupleQuestionId: entry.coupleQuestionId,
          no: entry.no,
          date: entry.date,
          category: entry.category,
          type: entry.type,
          content: entry.content,
          bothAnswered: Boolean(entry.bothAnswered),
          photoUrl: myPhoto ?? partnerPhoto ?? null,
          partnerPhotoUrl: myPhoto && partnerPhoto ? partnerPhoto : null,
          me: {
            nickname: myAns?.authorName || '나',
            answer: myAns?.content || (myPhoto ? '사진으로 답했어요' : '아직 답변 전이에요'),
          },
          partner: {
            nickname: partnerAns?.authorName || '연인',
            answer: entry.bothAnswered
              ? partnerAns?.content || (partnerPhoto ? '사진으로 답했어요' : '')
              : entry.partnerAnswered
                ? '내가 답하면 내용을 볼 수 있어요'
                : '상대방의 답변을 기다리고 있어요',
          },
          replies: Array.isArray(entry.replies)
            ? entry.replies.map((r) => ({
                id: r.replyId,
                author: r.authorName,
                text: r.content,
              }))
            : [],
        }
      })
    : []

  return {
    id: `book-${dto.year}`,
    year: dto.year,
    status: dto.status,
    title: dto.title,
    subtitle: dto.subtitle ?? '',
    coverColor: dto.paletteKey ?? 'lavender',
    sticker: dto.stickerKey ?? null,
    coverPhotoUrl: rawCoverPhotoUrl ? fileUrl(rawCoverPhotoUrl) : null,
    rawCoverPhotoUrl,
    completedCount: dto.completedCount ?? 0,
    totalTarget: dto.totalTarget ?? 365,
    availableMonths: Array.isArray(dto.availableMonths) ? dto.availableMonths : [],
    entries,
    detailLoaded: true,
  }
}

/** 1년 서재 — 특정 연도 문답 책 열람 (GET /api/mypage/qna-books/{year}) */
export async function fetchQnaBookDetail(year, month = null) {
  if (!hasServer) {
    return createInitialQnaBooks().find((b) => b.year === year) ?? null
  }
  const query = month != null ? `?month=${encodeURIComponent(month)}` : ''
  const dto = await request('GET', `/api/mypage/qna-books/${year}${query}`)
  return adaptQnaBookDetail(dto)
}

/**
 * 1년 서재 — 특정 연도 책 표지 꾸미기 저장 (PUT /api/mypage/qna-books/{year}/cover).
 * 새로 고른 로컬 이미지 URI가 있으면 먼저 /api/files/images에 업로드한 뒤 서버 URL을 저장한다.
 */
export async function saveQnaBookCover(book, draft) {
  if (!hasServer) {
    await wait()
    return normalizeBookCoverUpdate(book, draft)
  }

  let serverPhotoUrl = null
  const pickedUri = draft?.coverPhotoUrl ?? null
  if (pickedUri) {
    if (pickedUri.startsWith('/files/')) {
      serverPhotoUrl = pickedUri
    } else if (book?.rawCoverPhotoUrl && pickedUri === book.coverPhotoUrl) {
      serverPhotoUrl = book.rawCoverPhotoUrl
    } else {
      const uploaded = await upload('/api/files/images', {
        uri: pickedUri,
        name: `book-cover-${book.year}.jpg`,
        type: 'image/jpeg',
      })
      serverPhotoUrl = uploaded?.url ?? null
    }
  }

  const dto = await request('PUT', `/api/mypage/qna-books/${book.year}/cover`, {
    title: draft?.title ?? null,
    subtitle: draft?.subtitle ?? null,
    paletteKey: draft?.coverColor ?? 'lavender',
    stickerKey: draft?.sticker ?? null,
    coverPhotoUrl: serverPhotoUrl,
  })
  const adapted = adaptQnaBookSummary(dto)
  return book?.detailLoaded ? { ...adapted, entries: book.entries, detailLoaded: true } : adapted
}

function adaptPetStage(s) {
  return {
    level: s.level,
    label: s.label,
    reachedDate: s.reachedDate ?? null,
    accessory: s.accessory ?? null,
    note: s.note ?? '',
  }
}

/** 서버가 돌려준 펫 성장 앨범 응답을 UI 모델로 변환한다 */
export function adaptPetAlbum(dto) {
  const pastPets = Array.isArray(dto?.pastPets)
    ? dto.pastPets.map((past, idx) => ({
        id: `past-${idx}-${past.petKind ?? 'PET'}-${past.firstMetDate ?? idx}`,
        petKind: past?.petKind ?? 'HAM',
        petName: past?.petName || '우리 펫',
        inRoom: Boolean(past?.inRoom),
        firstMetDate: past?.firstMetDate ?? null,
        stages: Array.isArray(past?.stages) ? past.stages.map(adaptPetStage) : [],
      }))
    : []

  return {
    petKind: dto?.petKind ?? 'HAM',
    petName: dto?.petName || '우리 펫',
    currentLevel: dto?.currentLevel ?? 1,
    firstMetDate: dto?.firstMetDate ?? null,
    stages: Array.isArray(dto?.stages) ? dto.stages.map(adaptPetStage) : [],
    pastPets,
  }
}

/** 1년 서재 — 펫 5단계 성장 앨범 조회 (GET /api/mypage/pet-album) */
export async function fetchPetAlbum(fallbackPet) {
  if (!hasServer) return createInitialPetAlbum(fallbackPet)
  const dto = await request('GET', '/api/mypage/pet-album')
  return adaptPetAlbum(dto)
}

/** 이메일 회원 현재 비밀번호 확인 (POST /api/mypage/password/verify, 1단계) */
export async function verifyCurrentPassword(currentPassword) {
  if (!hasServer) {
    await wait()
    return true
  }
  await request('POST', '/api/mypage/password/verify', { currentPassword })
  return true
}

/** 이메일 회원 비밀번호 변경 (PATCH /api/mypage/password, 2단계) */
export async function changePassword({ currentPassword, newPassword }) {
  if (!hasServer) {
    await wait()
    return true
  }
  await request('PATCH', '/api/mypage/password', { currentPassword, newPassword })
  return true
}

/** 커플 연결 해제 및 회원 탈퇴 (DELETE /api/mypage/account) */
export async function withdrawAccount(confirmText) {
  if (!hasServer) {
    await wait()
    return { withdrawnUserId: null, coupleUnlinked: true, partnerRetained: true }
  }
  return request('DELETE', '/api/mypage/account', { confirmText })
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
    case 'INVALID_CURRENT_PASSWORD':
      return '현재 비밀번호가 맞지 않아요.'
    case 'PASSWORD_CHANGE_NOT_SUPPORTED':
      return '소셜 로그인 계정은 비밀번호를 변경할 수 없어요.'
    case 'SAME_AS_CURRENT_PASSWORD':
      return '현재 비밀번호와 다른 비밀번호로 입력해 주세요.'
    case 'INVALID_PASSWORD_FORMAT':
      return '영문과 숫자를 섞어 8~64자로 입력해 주세요. (공백·한글 불가)'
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
