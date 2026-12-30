import { GRASS_LEVELS, KOREA_REGIONS, getGrassLevel } from '../utils/koreaMap.js'
import { ApiError, fileUrl, hasServer, request, upload } from './client.js'

// 여행 지도 · 여행 기록 API 클라이언트 (DL-68).
// 서버 주소(EXPO_PUBLIC_API_URL)가 없으면 기존 목 데이터(travelMock.js)로 안전하게 폴백한다.

/** 서버 TravelPhotoResponse → UI 사진 모델 변환 (렌더용 절대 URL + 재전송용 원본 경로 보존) */
export function adaptTravelPhoto(dto, index = 0) {
  const rawPhotoUrl = dto?.photoUrl ?? ''
  return {
    id: dto.id,
    photoUrl: fileUrl(rawPhotoUrl),
    rawPhotoUrl,
    sortOrder: dto.sortOrder ?? index,
  }
}

/** 서버 TravelLogResponse → 여행 기록 UI 모델 변환 */
export function adaptTravelLog(dto) {
  const editable = Boolean(dto.editable)
  const photos = Array.isArray(dto.photos)
    ? [...dto.photos]
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((photo, idx) => adaptTravelPhoto(photo, idx))
    : []

  return {
    id: dto.id,
    coupleId: dto.coupleId,
    creatorId: editable ? 'me' : 'partner',
    rawCreatorId: dto.creatorId,
    creatorNickname: dto.creatorNickname ?? '우리',
    region: dto.region,
    visitDate: dto.visitDate,
    visitEndDate: dto.visitEndDate ?? null,
    content: dto.content ?? '',
    photos,
    editable,
    createdAt: dto.createdAt ?? null,
    updatedAt: dto.updatedAt ?? null,
  }
}

/** 서버 TravelMapResponse에서 직접 지정한 지역 대표 사진 매핑({ [regionCode]: photoId })을 추출한다 */
export function extractRegionCoverMap(mapResponse) {
  const coverMap = {}
  const regions = Array.isArray(mapResponse?.regions) ? mapResponse.regions : []
  for (const item of regions) {
    if (item?.region && item.customCover && item.coverPhotoId != null) {
      coverMap[item.region] = item.coverPhotoId
    }
  }
  return coverMap
}

/**
 * 전국 19개 지역 지도 요약 및 달성률 조회 (GET /api/travel/map).
 * 서버 주소가 없으면 null을 반환한다.
 */
export async function fetchTravelMap() {
  if (!hasServer) return null
  return request('GET', '/api/travel/map')
}

/**
 * 여행 기록 목록 조회 (GET /api/travel/logs 또는 ?region=SEOUL).
 * 서버 주소가 없으면 null을 반환한다.
 */
export async function fetchTravelLogs(region = null) {
  if (!hasServer) return null
  const query = region ? `?region=${encodeURIComponent(region)}` : ''
  const data = await request('GET', `/api/travel/logs${query}`)
  const list = Array.isArray(data?.logs) ? data.logs : []
  return list.map(adaptTravelLog)
}

/** 서버 TravelStampBookResponse → StampBookModal 표시 모델 변환 */
export function adaptTravelStampBook(dto) {
  const byCode = {}
  const serverStamps = Array.isArray(dto?.stamps) ? dto.stamps : []
  for (const item of serverStamps) {
    if (item?.region) byCode[item.region] = item
  }

  const entries = KOREA_REGIONS.map((region) => {
    const stamp = byCode[region.code]
    const visitCount = stamp?.visitCount ?? 0
    return {
      code: region.code,
      name: stamp?.name ?? region.name,
      shortName: stamp?.shortName ?? region.shortName,
      landmark: region.landmark,
      stampColor: region.stampColor,
      stampIcon: region.stampIcon,
      acquired: Boolean(stamp?.acquired),
      visitCount,
      firstVisitedDate: stamp?.firstVisitedDate ?? null,
      latestVisitedDate: stamp?.latestVisitedDate ?? null,
      grassLevel: GRASS_LEVELS[stamp?.grassLevel] ?? getGrassLevel(visitCount),
      coverPhotoUrl: stamp?.coverPhotoUrl ? fileUrl(stamp.coverPhotoUrl) : null,
    }
  })

  return {
    visitedCount: dto?.visitedCount ?? 0,
    totalCount: dto?.totalCount ?? entries.length,
    progressPercent: dto?.progressPercent ?? 0,
    rankLabel: dto?.rankLabel ?? '첫 발자취 대기 중',
    entries,
  }
}

/**
 * 전국 19개 지역 스탬프 도감 조회 (GET /api/travel/stamps).
 * 서버 주소가 없으면 null을 반환해 목/로컬 집계 데이터를 유지한다.
 */
export async function fetchTravelStamps() {
  if (!hasServer) return null
  const data = await request('GET', '/api/travel/stamps')
  return adaptTravelStampBook(data)
}

/**
 * 여행 탭 진입 시 지도 요약(대표 사진 포함)과 전체 여행 기록을 한 번에 조회한다.
 * 서버 주소가 없으면 null을 반환해 목 데이터를 유지한다.
 */
export async function fetchTravelOverview() {
  if (!hasServer) return null
  const [map, logs] = await Promise.all([fetchTravelMap(), fetchTravelLogs()])
  return {
    map,
    logs: logs ?? [],
    regionCoverMap: extractRegionCoverMap(map),
  }
}

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
}

const EXT_TO_MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
}

function extractImageExtension(path) {
  if (typeof path !== 'string' || !path) return ''
  const clean = path.split('?')[0].split('#')[0]
  const dot = clean.lastIndexOf('.')
  if (dot < 0) return ''
  const ext = clean.slice(dot + 1).toLowerCase()
  return EXT_TO_MIME[ext] ? ext : ''
}

function buildUploadFile(photo, index = 0) {
  const uri = photo.photoUrl
  const mimeLower = typeof photo.mimeType === 'string' ? photo.mimeType.toLowerCase().trim() : ''
  // ImagePicker가 실제 생성한 파일(uri) 확장자를 우선 보고, 없으면 mimeType → fileName → jpg 순으로 판별한다
  const ext =
    extractImageExtension(uri) ||
    MIME_TO_EXT[mimeLower] ||
    extractImageExtension(photo.fileName) ||
    'jpg'
  const savedExt = ext === 'jpeg' ? 'jpg' : ext
  return {
    uri,
    name: `travel-${index + 1}.${savedExt}`,
    type: EXT_TO_MIME[ext] ?? 'image/jpeg',
  }
}

/**
 * 여행 기록 사진 목록을 서버 업로드 URL 배열로 변환한다.
 * - 이미 서버에 올라간 사진(rawPhotoUrl 보유)은 재업로드 없이 그대로 유지한다.
 * - 새로 고른 로컬 사진은 POST /api/files/images로 올려 받은 경로를 사용한다.
 */
async function resolvePhotoUrls(photos = []) {
  const list = Array.isArray(photos) ? photos : []
  const urls = []
  for (let i = 0; i < list.length; i++) {
    const photo = list[i]
    if (!photo?.photoUrl) continue
    if (photo.rawPhotoUrl) {
      urls.push(photo.rawPhotoUrl)
      continue
    }
    const uploaded = await upload('/api/files/images', buildUploadFile(photo, i))
    if (!uploaded?.url) {
      throw new ApiError('FILE_UPLOAD_FAILED')
    }
    urls.push(uploaded.url)
  }
  return urls
}

function toTravelLogPayload(draft, photoUrls) {
  const visitDate = draft.visitDate
  const visitEndDate = draft.visitEndDate && draft.visitEndDate > visitDate ? draft.visitEndDate : null
  const content = draft.content?.trim() || null
  return {
    region: draft.region,
    visitDate,
    visitEndDate,
    content,
    photoUrls,
  }
}

/**
 * 여행 기록 등록 (POST /api/files/images + POST /api/travel/logs).
 * 서버 주소가 없으면 null을 반환해 목 데이터 동작으로 폴백한다.
 */
export async function createTravelLog(draft) {
  if (!hasServer) return null
  const photoUrls = await resolvePhotoUrls(draft.photos)
  const dto = await request('POST', '/api/travel/logs', toTravelLogPayload(draft, photoUrls))
  return adaptTravelLog(dto)
}

/**
 * 여행 기록 수정 (신규 사진만 POST /api/files/images 업로드 + PATCH /api/travel/logs/{logId}).
 * 서버 주소가 없으면 null을 반환해 목 데이터 동작으로 폴백한다.
 */
export async function updateTravelLog(logId, draft) {
  if (!hasServer) return null
  const photoUrls = await resolvePhotoUrls(draft.photos)
  const dto = await request(
    'PATCH',
    `/api/travel/logs/${encodeURIComponent(logId)}`,
    toTravelLogPayload(draft, photoUrls),
  )
  return adaptTravelLog(dto)
}

/**
 * 여행 기록 삭제 (DELETE /api/travel/logs/{logId}).
 * 서버 주소가 없으면 false를 반환해 목 데이터 동작으로 폴백한다.
 */
export async function deleteTravelLog(logId) {
  if (!hasServer) return false
  await request('DELETE', `/api/travel/logs/${encodeURIComponent(logId)}`)
  return true
}

/**
 * 포토 뷰 지역 대표 사진 지정·변경 (PUT /api/travel/regions/{region}/cover).
 * 서버 주소가 없으면 null을 반환해 목 데이터 동작으로 폴백한다.
 */
export async function updateRegionCoverPhoto(regionCode, photoId) {
  if (!hasServer) return null
  const dto = await request(
    'PUT',
    `/api/travel/regions/${encodeURIComponent(regionCode)}/cover`,
    { photoId },
  )
  return {
    region: dto.region,
    photoId: dto.photoId,
    photoUrl: fileUrl(dto.photoUrl),
    updatedAt: dto.updatedAt ?? null,
  }
}

/** 여행 지도 API 오류 코드를 쉬운 한국어 문구로 바꾼다 */
export function travelErrorMessage(
  error,
  fallback = '여행 기록을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
) {
  switch (error?.code) {
    case 'NETWORK':
      return '서버와 연결할 수 없어요. 네트워크를 확인해 주세요.'
    case 'UNAUTHORIZED':
    case 'INVALID_TOKEN':
    case 'EXPIRED_TOKEN':
      return '로그인이 만료되었어요. 다시 로그인해 주세요.'
    case 'NOT_COUPLED':
      return '커플 연결 후 여행 지도를 이용할 수 있어요.'
    case 'TRAVEL_LOG_NOT_FOUND':
      return '이미 삭제되었거나 찾을 수 없는 여행 기록이에요.'
    case 'NOT_MY_TRAVEL_LOG':
      return '상대방이 작성한 여행 기록은 수정하거나 삭제할 수 없어요.'
    case 'TRAVEL_PHOTO_NOT_FOUND':
      return '선택한 사진을 찾을 수 없어요.'
    case 'TRAVEL_PHOTO_REGION_MISMATCH':
      return '해당 지역에 등록된 사진만 대표 사진으로 지정할 수 있어요.'
    case 'INVALID_IMAGE_URL':
      return '사진 업로드 정보가 올바르지 않아요. 다시 첨부해 주세요.'
    case 'FILE_TOO_LARGE':
      return '사진 용량이 너무 커요. 10MB 이하 사진으로 올려 주세요.'
    case 'UNSUPPORTED_FILE_TYPE':
      return '지원하지 않는 사진 형식이에요. JPG·PNG·WEBP 파일을 사용해 주세요.'
    case 'FILE_UPLOAD_FAILED':
      return '사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.'
    case 'INVALID_INPUT':
      return '날짜나 여행 기록 내용을 다시 확인해 주세요.'
    default:
      return fallback
  }
}
