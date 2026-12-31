/**
 * 대한민국 17개 행정구역(시/도) + 울릉도·독도(총 19개 지역) 도트 퍼즐 맵 데이터 및 유틸 (DL-61, DL-62).
 *
 * - 31×36 픽셀 그리드 위에 19개 지역을 지리적 위치에 맞게 배치하고,
 *   각 지역의 픽셀 셀 집합을 직교(계단형) SVG Path로 자동 변환한다.
 * - 모든 지역이 정확히 맞물려 틈새나 겹침이 없고, 포토 뷰(DL-62)의
 *   ClipPath로도 동일한 Path와 bbox를 그대로 활용할 수 있다.
 */

export const MAP_CELL_SIZE = 10
export const MAP_COLS = 34
export const MAP_ROWS = 36
export const MAP_VIEWBOX = {
  width: MAP_COLS * MAP_CELL_SIZE,
  height: MAP_ROWS * MAP_CELL_SIZE,
}

export const REGION_META_LIST = [
  { code: 'SEOUL', char: 'S', name: '서울특별시', shortName: '서울', landmark: '남산타워', stampColor: '#7C69C4', stampIcon: 'tower' },
  { code: 'INCHEON', char: 'I', name: '인천광역시', shortName: '인천', landmark: '월미도', stampColor: '#5B9BD5', stampIcon: 'wave' },
  { code: 'GYEONGGI', char: 'G', name: '경기도', shortName: '경기', landmark: '수원화성', stampColor: '#7AA95C', stampIcon: 'castle' },
  { code: 'GANGWON', char: 'W', name: '강원특별자치도', shortName: '강원', landmark: '동해바다', stampColor: '#4BA3C7', stampIcon: 'wave' },
  { code: 'CHUNGNAM', char: 'C', name: '충청남도', shortName: '충남', landmark: '태안노을', stampColor: '#E08E5A', stampIcon: 'sun' },
  { code: 'SEJONG', char: 'J', name: '세종특별자치시', shortName: '세종', landmark: '호수공원', stampColor: '#6BAE92', stampIcon: 'tree' },
  { code: 'DAEJEON', char: 'D', name: '대전광역시', shortName: '대전', landmark: '엑스포탑', stampColor: '#E3A94B', stampIcon: 'star' },
  { code: 'CHUNGBUK', char: 'B', name: '충청북도', shortName: '충북', landmark: '단양팔경', stampColor: '#6A9B76', stampIcon: 'mountain' },
  { code: 'JEONBUK', char: 'F', name: '전북특별자치도', shortName: '전북', landmark: '한옥마을', stampColor: '#D97A7A', stampIcon: 'castle' },
  { code: 'GWANGJU', char: 'Q', name: '광주광역시', shortName: '광주', landmark: '무등산', stampColor: '#8A74C9', stampIcon: 'mountain' },
  { code: 'JEONNAM', char: 'M', name: '전라남도', shortName: '전남', landmark: '여수밤바다', stampColor: '#5578C2', stampIcon: 'star' },
  { code: 'GYEONGBUK', char: 'K', name: '경상북도', shortName: '경북', landmark: '첨성대', stampColor: '#C48A5A', stampIcon: 'tower' },
  { code: 'DAEGU', char: 'E', name: '대구광역시', shortName: '대구', landmark: '팔공산', stampColor: '#D67B96', stampIcon: 'mountain' },
  { code: 'ULSAN', char: 'U', name: '울산광역시', shortName: '울산', landmark: '간절곶', stampColor: '#4E9CA8', stampIcon: 'sun' },
  { code: 'GYEONGNAM', char: 'N', name: '경상남도', shortName: '경남', landmark: '통영바다', stampColor: '#5D96C9', stampIcon: 'wave' },
  { code: 'BUSAN', char: 'P', name: '부산광역시', shortName: '부산', landmark: '광안대교', stampColor: '#5285D1', stampIcon: 'wave' },
  { code: 'JEJU', char: 'Z', name: '제주특별자치도', shortName: '제주', landmark: '한라산', stampColor: '#E5895C', stampIcon: 'mountain' },
  { code: 'ULLEUNG', char: 'L', name: '울릉도', shortName: '울릉', landmark: '성인봉', stampColor: '#49A69B', stampIcon: 'mountain' },
  { code: 'DOKDO', char: 'O', name: '독도', shortName: '독도', landmark: '동도·서도', stampColor: '#5975C9', stampIcon: 'star' },
]

export const TOTAL_REGION_COUNT = REGION_META_LIST.length

// GitHub 잔디 스타일 5단계 보라 그라데이션 (0회 / 1~2회 / 3~5회 / 6~9회 / 10회 이상)
export const GRASS_LEVELS = [
  { level: 0, label: '0회', min: 0, max: 0, fill: '#ECEAE3', stroke: '#CFCBC0', textColor: '#6F6B63', isDark: false },
  { level: 1, label: '1~2회', min: 1, max: 2, fill: '#E7E0FA', stroke: '#FFFFFF', textColor: '#503D8E', isDark: false },
  { level: 2, label: '3~5회', min: 3, max: 5, fill: '#CBBDF3', stroke: '#FFFFFF', textColor: '#3E2D78', isDark: false },
  { level: 3, label: '6~9회', min: 6, max: 9, fill: '#9B84E1', stroke: '#FFFFFF', textColor: '#FFFFFF', isDark: true },
  { level: 4, label: '10회+', min: 10, max: Infinity, fill: '#634BB8', stroke: '#FFFFFF', textColor: '#FFFFFF', isDark: true },
]

/**
 * 지역 방문 횟수로부터 5단계 보라 잔디 스타일 메타를 반환한다.
 * - 0회: Lv.0 (미방문)
 * - 1~2회: Lv.1 (연한 라벤더)
 * - 3~5회: Lv.2 (연보라)
 * - 6~9회: Lv.3 (중간~진보라, 밝은 텍스트)
 * - 10회 이상: Lv.4 (딥 퍼플, 밝은 텍스트)
 */
export function getGrassLevel(visitCount = 0) {
  const count = Math.max(0, Number(visitCount) || 0)
  if (count === 0) return GRASS_LEVELS[0]
  if (count <= 2) return GRASS_LEVELS[1]
  if (count <= 5) return GRASS_LEVELS[2]
  if (count <= 9) return GRASS_LEVELS[3]
  return GRASS_LEVELS[4]
}

// 34열 × 36행 도트 한반도 퍼즐 맵 (17개 시/도 + 울릉도 L + 울릉도 동남동쪽 독도 O)
const RAW_GRID = [
  '........GGGGGGWWWWW...............',
  '.......GGGGGGGGWWWWWW.............',
  '......GGGGGGGGGGWWWWWW............',
  '.....IIIGGGSSSGGWWWWWWW...........',
  '.....IIIGGSSSSGGWWWWWWWW..........',
  '.....IIIGGSSSSGGWWWWWWWW..........',
  '......IIGGGSSGGGWWWWWWWWW.........',
  '.......GGGGGGGGGGWWWWWWWWW........',
  '.......GGGGGGGGGGWWWWWWWWW........',
  '.......GGGGGGGBBBWWWWWWWWW........',
  '.....CCCCGGGGGBBBBWWWWWWWW........',
  '....CCCCCCGGGBBBBBBBKKKKKK.LL.....',
  '....CCCCCCCJJBBBBBBBKKKKKK.LLL.OO.',
  '....CCCCCCCJJBBBBBBKKKKKKK.LL..OO.',
  '.....CCCCCCJJBBBBBKKKKKKKK........',
  '.....CCCCCCDDDBBBKKKKKKKKK........',
  '......CCCCCDDDDBBKKKKKKKKK........',
  '......CCCCCFFBBBBKKKKKKKKK........',
  '......FFFFFFFBBBBKKKEEKKKK........',
  '.....FFFFFFFFFBBKKKEEEKKKK........',
  '.....FFFFFFFFFFKKKKEEEKKKK........',
  '.....FFFFFFFFFFKKNEEEEKKUU........',
  '....FFFFFFFFFNNNNNNKKKKUUU........',
  '....MMMMQQQMMNNNNNNNKKUUUU........',
  '...MMMMMQQQMMNNNNNNNNNNUUU........',
  '...MMMMMQQQMMNNNNNNNNNNPPP........',
  '...MMMMMMMMMMNNNNNNNNNPPPP........',
  '..MMMMMMMMMMMNNNNNNNNPPPPP........',
  '..MMMMMMMMMM.NNNNNNN..PP..........',
  '..MMMMMMMM....NNNN................',
  '...MMMMMM.........................',
  '....MMMM..........................',
  '..................................',
  '.....ZZZZZZ.......................',
  '....ZZZZZZZZ......................',
  '.....ZZZZZZ.......................',
]

// 도트 라벨이 겹치지 않고 보기 좋게 자리 잡도록 일부 지역의 라벨 좌표 미세 보정 (그리드 좌표 기준)
const LABEL_ANCHOR_OVERRIDES = {
  GYEONGGI: { x: 10.5, y: 8.1 },
  CHUNGNAM: { x: 7.5, y: 13.6 },
  CHUNGBUK: { x: 15.2, y: 13.0 },
  GYEONGBUK: { x: 21.8, y: 15.0 },
  JEONNAM: { x: 6.4, y: 27.6 },
  GYEONGNAM: { x: 16.7, y: 25.0 },
  SEOUL: { x: 12.0, y: 5.0 },
  INCHEON: { x: 6.5, y: 4.5 },
  SEJONG: { x: 12.0, y: 13.5 },
  DAEJEON: { x: 12.6, y: 16.0 },
  GWANGJU: { x: 9.5, y: 24.5 },
  DAEGU: { x: 20.1, y: 20.2 },
  ULSAN: { x: 24.5, y: 23.4 },
  BUSAN: { x: 23.9, y: 26.8 },
  JEJU: { x: 8.0, y: 34.6 },
  ULLEUNG: { x: 28.2, y: 12.5 },
  DOKDO: { x: 32.0, y: 13.0 },
}

const CHAR_TO_META = Object.fromEntries(REGION_META_LIST.map((r) => [r.char, r]))

/**
 * 픽셀 셀 좌표 배열([{ x, y }])로부터 닫힌 직교 SVG Path 문자열과 바운딩 박스를 생성한다.
 * 인접 셀이 없는 외곽 방향 변만 추출해 시계방향 루프로 연결하고, 동일 직선상의 중간 점을 정리한다.
 */
export function buildPixelRegionPath(cells, cellSize = MAP_CELL_SIZE) {
  if (!cells.length) {
    return { path: '', bbox: { x: 0, y: 0, width: 0, height: 0 }, center: { x: 0, y: 0 } }
  }

  const occupied = new Set(cells.map((c) => `${c.x},${c.y}`))
  const outgoing = new Map()

  const addEdge = (x1, y1, x2, y2) => {
    const key = `${x1},${y1}`
    if (!outgoing.has(key)) outgoing.set(key, [])
    outgoing.get(key).push({ x1, y1, x2, y2, used: false })
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const { x, y } of cells) {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x + 1 > maxX) maxX = x + 1
    if (y + 1 > maxY) maxY = y + 1

    if (!occupied.has(`${x},${y - 1}`)) addEdge(x, y, x + 1, y)
    if (!occupied.has(`${x + 1},${y}`)) addEdge(x + 1, y, x + 1, y + 1)
    if (!occupied.has(`${x},${y + 1}`)) addEdge(x + 1, y + 1, x, y + 1)
    if (!occupied.has(`${x - 1},${y}`)) addEdge(x, y + 1, x, y)
  }

  // 모든 방향 변을 닫힌 루프들로 추적
  const loops = []
  for (const edges of outgoing.values()) {
    for (const startEdge of edges) {
      if (startEdge.used) continue
      const pts = [{ x: startEdge.x1, y: startEdge.y1 }]
      let cur = startEdge
      while (cur && !cur.used) {
        cur.used = true
        pts.push({ x: cur.x2, y: cur.y2 })
        const nextList = outgoing.get(`${cur.x2},${cur.y2}`) || []
        // 같은 방향으로 직진하거나 우회전 우선 선택하여 교차점에서도 자연스럽게 닫히도록 한다
        const dx = cur.x2 - cur.x1
        const dy = cur.y2 - cur.y1
        const candidates = nextList.filter((e) => !e.used)
        if (!candidates.length) break
        if (candidates.length === 1) {
          cur = candidates[0]
        } else {
          // 직각 교차(체커보드 코너) 시 우회전 우선
          cur =
            candidates.find((e) => {
              const ndx = e.x2 - e.x1
              const ndy = e.y2 - e.y1
              return dx * ndy - dy * ndx > 0
            }) || candidates[0]
        }
      }
      if (pts.length > 2) {
        // 마지막 점이 시작점과 같으면 제거 후 단순화
        pts.pop()
        loops.push(simplifyCollinear(pts))
      }
    }
  }

  const path = loops
    .map((loop) =>
      loop
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x * cellSize} ${p.y * cellSize}`)
        .join(' ') + ' Z',
    )
    .join(' ')

  const bbox = {
    x: minX * cellSize,
    y: minY * cellSize,
    width: (maxX - minX) * cellSize,
    height: (maxY - minY) * cellSize,
  }

  const avgX = cells.reduce((sum, c) => sum + (c.x + 0.5), 0) / cells.length
  const avgY = cells.reduce((sum, c) => sum + (c.y + 0.5), 0) / cells.length

  return {
    path,
    bbox,
    center: { x: avgX * cellSize, y: avgY * cellSize },
  }
}

function simplifyCollinear(points) {
  const n = points.length
  if (n <= 3) return points
  const result = []
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n]
    const cur = points[i]
    const next = points[(i + 1) % n]
    const sameX = prev.x === cur.x && cur.x === next.x
    const sameY = prev.y === cur.y && cur.y === next.y
    if (!sameX && !sameY) result.push(cur)
  }
  return result
}

function buildKoreaRegions() {
  const cellsByCode = Object.fromEntries(REGION_META_LIST.map((r) => [r.code, []]))

  for (let y = 0; y < RAW_GRID.length; y++) {
    const row = RAW_GRID[y]
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]
      if (ch === '.') continue
      const meta = CHAR_TO_META[ch]
      if (meta) cellsByCode[meta.code].push({ x, y })
    }
  }

  return REGION_META_LIST.map((meta) => {
    const cells = cellsByCode[meta.code]
    const { path, bbox, center } = buildPixelRegionPath(cells, MAP_CELL_SIZE)
    const override = LABEL_ANCHOR_OVERRIDES[meta.code]
    const labelPos = override
      ? { x: override.x * MAP_CELL_SIZE, y: override.y * MAP_CELL_SIZE }
      : center

    return {
      code: meta.code,
      name: meta.name,
      shortName: meta.shortName,
      landmark: meta.landmark,
      stampColor: meta.stampColor,
      stampIcon: meta.stampIcon,
      cells,
      path,
      bbox,
      center,
      labelPos,
    }
  })
}

export const KOREA_REGIONS = buildKoreaRegions()
export const KOREA_REGION_MAP = Object.fromEntries(KOREA_REGIONS.map((r) => [r.code, r]))

export function getRegionByCode(code) {
  return KOREA_REGION_MAP[code] ?? null
}

/**
 * 특정 지역에 등록된 모든 여행 기록의 사진 목록을 최신 기록·정렬 순으로 모아 반환한다 (DL-65).
 */
export function collectRegionPhotos(logs = [], regionCode) {
  if (!regionCode) return []
  const regionLogs = logs
    .filter((log) => log.region === regionCode)
    .sort((a, b) => {
      const dateCmp = String(b.visitDate ?? '').localeCompare(String(a.visitDate ?? ''))
      if (dateCmp !== 0) return dateCmp
      return String(b.id ?? '').localeCompare(String(a.id ?? ''))
    })

  const photos = []
  for (const log of regionLogs) {
    const list = Array.isArray(log.photos)
      ? [...log.photos].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      : []
    for (const photo of list) {
      if (!photo?.photoUrl) continue
      photos.push({
        id: photo.id,
        photoUrl: photo.photoUrl,
        sortOrder: photo.sortOrder ?? 0,
        logId: log.id,
        visitDate: log.visitDate,
        visitEndDate: log.visitEndDate ?? null,
        creatorNickname: log.creatorNickname ?? '우리',
      })
    }
  }
  return photos
}

/**
 * 여행 기록 변경(수정·삭제) 이후 더 이상 해당 지역에 존재하지 않는 대표 사진 ID를 정리한다 (DL-65).
 */
export function pruneRegionCoverMap(logs = [], regionCoverMap = {}) {
  const next = {}
  for (const [regionCode, photoId] of Object.entries(regionCoverMap || {})) {
    if (!photoId) continue
    const regionPhotos = collectRegionPhotos(logs, regionCode)
    if (regionPhotos.some((p) => p.id === photoId)) {
      next[regionCode] = photoId
    }
  }
  return next
}

/**
 * 여행 기록 목록을 19개 지역별 요약 정보와 전국 발자취 달성률로 집계한다.
 * regionCoverMap({ [regionCode]: photoId })에 지정된 대표 사진이 존재하면 우선 사용하고,
 * 삭제/이동 등으로 사라졌을 때는 자동으로 해당 지역의 남은 최신 사진으로 폴백한다 (DL-65).
 */
export function summarizeTravelLogs(logs = [], regionCoverMap = {}) {
  const byRegion = {}
  for (const region of KOREA_REGIONS) {
    byRegion[region.code] = {
      regionCode: region.code,
      visited: false,
      visitCount: 0,
      grassLevel: GRASS_LEVELS[0],
      firstVisitedDate: null,
      latestVisitedDate: null,
      latestLog: null,
      coverPhotoId: null,
      coverPhotoUrl: null,
      isCustomCover: false,
      photoCount: 0,
      logs: [],
    }
  }

  for (const log of logs) {
    const bucket = byRegion[log.region]
    if (!bucket) continue
    bucket.logs.push(log)
  }

  let visitedCount = 0
  for (const region of KOREA_REGIONS) {
    const bucket = byRegion[region.code]
    if (!bucket.logs.length) continue
    bucket.logs.sort((a, b) => {
      const dateCmp = String(b.visitDate ?? '').localeCompare(String(a.visitDate ?? ''))
      if (dateCmp !== 0) return dateCmp
      return String(b.id ?? '').localeCompare(String(a.id ?? ''))
    })
    bucket.visited = true
    bucket.visitCount = bucket.logs.length
    bucket.grassLevel = getGrassLevel(bucket.visitCount)
    bucket.latestLog = bucket.logs[0]
    bucket.latestVisitedDate = bucket.logs[0].visitDate ?? null
    bucket.firstVisitedDate = bucket.logs[bucket.logs.length - 1].visitDate ?? null

    const regionPhotos = collectRegionPhotos(bucket.logs, region.code)
    bucket.photoCount = regionPhotos.length
    const selectedCoverId = regionCoverMap?.[region.code] ?? null
    const matchedCover = selectedCoverId
      ? regionPhotos.find((p) => p.id === selectedCoverId) ?? null
      : null

    if (matchedCover) {
      bucket.coverPhotoId = matchedCover.id
      bucket.coverPhotoUrl = matchedCover.photoUrl
      bucket.isCustomCover = true
    } else if (regionPhotos.length > 0) {
      bucket.coverPhotoId = regionPhotos[0].id
      bucket.coverPhotoUrl = regionPhotos[0].photoUrl
      bucket.isCustomCover = false
    } else {
      bucket.coverPhotoId = null
      bucket.coverPhotoUrl = null
      bucket.isCustomCover = false
    }
    visitedCount += 1
  }

  const progress = calculateTravelProgress(visitedCount, TOTAL_REGION_COUNT)

  return {
    byRegion,
    visitedCount: progress.visitedCount,
    totalCount: progress.totalCount,
    progressPercent: progress.percent,
    progressLabel: progress.rankLabel,
  }
}

/**
 * 전국 발자취 달성률(%)과 여행 등급 라벨을 계산한다 (DL-63).
 * - 정수 반올림 정책(0~100%)으로 통일하며, 방문 0건 초기 상태도 안전하게 처리한다.
 */
export function calculateTravelProgress(visitedCount = 0, totalCount = TOTAL_REGION_COUNT) {
  const safeTotal = Math.max(1, Number(totalCount) || TOTAL_REGION_COUNT)
  const safeVisited = Math.min(safeTotal, Math.max(0, Number(visitedCount) || 0))
  const percent = Math.round((safeVisited / safeTotal) * 100)

  let rankLabel = '첫 발자취 대기 중'
  if (percent >= 100) rankLabel = '전국 완전 정복'
  else if (percent >= 75) rankLabel = '전국 정복 직전'
  else if (percent >= 50) rankLabel = '전국 누비는 커플'
  else if (percent >= 25) rankLabel = '발자취 수집가'
  else if (safeVisited > 0) rankLabel = '설레는 첫 여행'

  return {
    visitedCount: safeVisited,
    totalCount: safeTotal,
    percent,
    rankLabel,
  }
}

/**
 * 지역 스탬프 도감 팝업용 19개 지역 스탬프 목록을 생성한다 (DL-63).
 * - 획득 스탬프는 최초 방문일·방문 횟수·대표 사진을 포함하고, 미획득 스탬프는 잠금 상태로 표시한다.
 */
export function buildStampBookEntries(summary) {
  const byRegion = summary?.byRegion ?? {}
  return KOREA_REGIONS.map((region) => {
    const info = byRegion[region.code]
    const acquired = Boolean(info?.visited)
    return {
      code: region.code,
      name: region.name,
      shortName: region.shortName,
      landmark: region.landmark,
      stampColor: region.stampColor,
      stampIcon: region.stampIcon,
      acquired,
      visitCount: info?.visitCount ?? 0,
      firstVisitedDate: info?.firstVisitedDate ?? null,
      latestVisitedDate: info?.latestVisitedDate ?? null,
      grassLevel: info?.grassLevel ?? GRASS_LEVELS[0],
      coverPhotoUrl: info?.coverPhotoUrl ?? null,
    }
  })
}

export function filterStampEntries(entries = [], filter = 'all') {
  if (filter === 'acquired') return entries.filter((e) => e.acquired)
  if (filter === 'unacquired') return entries.filter((e) => !e.acquired)
  return entries
}

export function formatShortDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return ''
  const [y, m, d] = dateStr.split('-')
  if (!y || !m || !d) return dateStr
  return `${y}.${m}.${d}`
}

export function formatVisitDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return ''
  const [y, m, d] = dateStr.split('-')
  if (!y || !m || !d) return dateStr
  return `${Number(y)}년 ${Number(m)}월 ${Number(d)}일`
}

/** 연박 기간 라벨 계산 (예: 2박 3일). 당일치기이면 null */
export function getTripDurationLabel(visitDate, visitEndDate) {
  if (!visitDate || !visitEndDate || visitEndDate <= visitDate) return null
  if (!isValidVisitDate(visitDate) || !isValidVisitDate(visitEndDate)) return null
  const [sy, sm, sd] = visitDate.split('-').map(Number)
  const [ey, em, ed] = visitEndDate.split('-').map(Number)
  const diffDays = Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86400000)
  if (diffDays <= 0) return null
  return `${diffDays}박 ${diffDays + 1}일`
}

/** 단일/연박 방문 날짜 표시 문자열 */
export function formatVisitRange(visitDate, visitEndDate) {
  if (!visitDate) return ''
  if (!visitEndDate || visitEndDate <= visitDate) return formatVisitDate(visitDate)
  const [sy, sm, sd] = visitDate.split('-').map(Number)
  const [ey, em, ed] = visitEndDate.split('-').map(Number)
  if (sy === ey) {
    return `${sy}년 ${sm}월 ${sd}일 ~ ${em}월 ${ed}일`
  }
  return `${sy}년 ${sm}월 ${sd}일 ~ ${ey}년 ${em}월 ${ed}일`
}

export const MAX_TRAVEL_PHOTOS = 10
export const MAX_TRAVEL_CONTENT_LENGTH = 2000

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function isValidVisitDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr)) return false
  const [y, m, d] = dateStr.split('-').map(Number)
  if (m < 1 || m > 12 || d < 1 || d > 31) return false
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

/**
 * 여행 기록 등록·수정 입력값 검증 (DL-64).
 * - 지역(19개 유효 코드)과 방문 시작 날짜('YYYY-MM-DD')는 필수다.
 * - 연박 종료일(visitEndDate)은 선택이며, 입력 시 시작일보다 빠를 수 없다.
 * - 사진 또는 여행 일기(content) 중 최소 1개 이상 입력해야 저장할 수 있다.
 */
export function validateTravelLogInput({ region, visitDate, visitEndDate = null, content = '', photos = [] }) {
  if (!getRegionByCode(region)) {
    return { valid: false, error: '유효한 지역을 선택해 주세요.' }
  }
  if (!isValidVisitDate(visitDate)) {
    return { valid: false, error: '올바른 방문 날짜를 선택해 주세요.' }
  }
  if (visitEndDate != null && visitEndDate !== '') {
    if (!isValidVisitDate(visitEndDate)) {
      return { valid: false, error: '올바른 종료 날짜를 선택해 주세요.' }
    }
    if (visitEndDate < visitDate) {
      return { valid: false, error: '종료 날짜는 시작 날짜보다 빠를 수 없어요.' }
    }
  }
  const trimmedContent = String(content ?? '').trim()
  const photoList = Array.isArray(photos) ? photos : []

  if (trimmedContent.length > MAX_TRAVEL_CONTENT_LENGTH) {
    return { valid: false, error: `여행 일기는 최대 ${MAX_TRAVEL_CONTENT_LENGTH}자까지 작성할 수 있어요.` }
  }
  if (photoList.length > MAX_TRAVEL_PHOTOS) {
    return { valid: false, error: `사진은 최대 ${MAX_TRAVEL_PHOTOS}장까지 첨부할 수 있어요.` }
  }
  if (trimmedContent.length === 0 && photoList.length === 0) {
    return { valid: false, error: '사진을 추가하거나 여행 일기를 작성해 주세요.' }
  }
  return { valid: true, error: null }
}

/** 본인이 작성한 여행 기록인지 판별한다 (상대방이 쓴 일기는 수정·삭제 불가, DL-64) */
export function canEditTravelLog(log, currentUserId = 'me') {
  if (!log) return false
  if (typeof log.editable === 'boolean') return log.editable
  return log.creatorId === currentUserId
}

/** 사진 배열에서 index 위치의 사진을 delta(-1 또는 +1) 방향으로 한 칸 이동한다 */
export function movePhotoInList(photos = [], index, delta) {
  const nextIndex = index + delta
  if (index < 0 || index >= photos.length || nextIndex < 0 || nextIndex >= photos.length) {
    return photos
  }
  const copy = [...photos]
  const [picked] = copy.splice(index, 1)
  copy.splice(nextIndex, 0, picked)
  return copy.map((p, idx) => ({ ...p, sortOrder: idx }))
}
