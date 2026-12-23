/**
 * 대한민국 17개 행정구역(시/도) 도트 퍼즐 맵 데이터 및 유틸 (DL-61).
 *
 * - 26×36 픽셀 그리드 위에 17개 시/도를 지리적 위치에 맞게 배치하고,
 *   각 지역의 픽셀 셀 집합을 직교(계단형) SVG Path로 자동 변환한다.
 * - 모든 시/도가 정확히 맞물려 틈새나 겹침이 없고, 추후 포토 뷰(DL-62)의
 *   ClipPath로도 동일한 Path와 bbox를 그대로 활용할 수 있다.
 */

export const MAP_CELL_SIZE = 10
export const MAP_COLS = 26
export const MAP_ROWS = 36
export const MAP_VIEWBOX = {
  width: MAP_COLS * MAP_CELL_SIZE,
  height: MAP_ROWS * MAP_CELL_SIZE,
}

export const REGION_META_LIST = [
  { code: 'SEOUL', char: 'S', name: '서울특별시', shortName: '서울' },
  { code: 'INCHEON', char: 'I', name: '인천광역시', shortName: '인천' },
  { code: 'GYEONGGI', char: 'G', name: '경기도', shortName: '경기' },
  { code: 'GANGWON', char: 'W', name: '강원특별자치도', shortName: '강원' },
  { code: 'CHUNGNAM', char: 'C', name: '충청남도', shortName: '충남' },
  { code: 'SEJONG', char: 'J', name: '세종특별자치시', shortName: '세종' },
  { code: 'DAEJEON', char: 'D', name: '대전광역시', shortName: '대전' },
  { code: 'CHUNGBUK', char: 'B', name: '충청북도', shortName: '충북' },
  { code: 'JEONBUK', char: 'F', name: '전북특별자치도', shortName: '전북' },
  { code: 'GWANGJU', char: 'Q', name: '광주광역시', shortName: '광주' },
  { code: 'JEONNAM', char: 'M', name: '전라남도', shortName: '전남' },
  { code: 'GYEONGBUK', char: 'K', name: '경상북도', shortName: '경북' },
  { code: 'DAEGU', char: 'E', name: '대구광역시', shortName: '대구' },
  { code: 'ULSAN', char: 'U', name: '울산광역시', shortName: '울산' },
  { code: 'GYEONGNAM', char: 'N', name: '경상남도', shortName: '경남' },
  { code: 'BUSAN', char: 'P', name: '부산광역시', shortName: '부산' },
  { code: 'JEJU', char: 'Z', name: '제주특별자치도', shortName: '제주' },
]

export const TOTAL_REGION_COUNT = REGION_META_LIST.length

// 26열 × 36행 도트 한반도 퍼즐 맵 (각 문자는 위 REGION_META_LIST의 char와 1:1 매핑)
const RAW_GRID = [
  '........GGGGGGWWWWW.......',
  '.......GGGGGGGGWWWWWW.....',
  '......GGGGGGGGGGWWWWWW....',
  '.....IIIGGGSSSGGWWWWWWW...',
  '.....IIIGGSSSSGGWWWWWWWW..',
  '.....IIIGGSSSSGGWWWWWWWW..',
  '......IIGGGSSGGGWWWWWWWWW.',
  '.......GGGGGGGGGGWWWWWWWWW',
  '.......GGGGGGGGGGWWWWWWWWW',
  '.......GGGGGGGBBBWWWWWWWWW',
  '.....CCCCGGGGGBBBBWWWWWWWW',
  '....CCCCCCGGGBBBBBBBKKKKKK',
  '....CCCCCCCJJBBBBBBBKKKKKK',
  '....CCCCCCCJJBBBBBBKKKKKKK',
  '.....CCCCCCJJBBBBBKKKKKKKK',
  '.....CCCCCCDDDBBBKKKKKKKKK',
  '......CCCCCDDDDBBKKKKKKKKK',
  '......CCCCCFFBBBBKKKKKKKKK',
  '......FFFFFFFBBBBKKKEEKKKK',
  '.....FFFFFFFFFBBKKKEEEKKKK',
  '.....FFFFFFFFFFKKKKEEEKKKK',
  '.....FFFFFFFFFFKKNEEEEKKUU',
  '....FFFFFFFFFNNNNNNKKKKUUU',
  '....MMMMQQQMMNNNNNNNKKUUUU',
  '...MMMMMQQQMMNNNNNNNNNNUUU',
  '...MMMMMQQQMMNNNNNNNNNNPPP',
  '...MMMMMMMMMMNNNNNNNNNPPPP',
  '..MMMMMMMMMMMNNNNNNNNPPPPP',
  '..MMMMMMMMMM.NNNNNNN..PP..',
  '..MMMMMMMM....NNNN........',
  '...MMMMMM.................',
  '....MMMM..................',
  '..........................',
  '.....ZZZZZZ...............',
  '....ZZZZZZZZ..............',
  '.....ZZZZZZ...............',
]

// 도트 라벨이 겹치지 않고 보기 좋게 자리 잡도록 일부 큰/감싸는 지역의 라벨 좌표만 미세 보정 (그리드 좌표 기준)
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
 * 여행 기록 목록을 17개 시/도별 요약 정보와 전국 발자취 달성률로 집계한다.
 * 추후 DL-62(포토/잔디 뷰), DL-63(달성률·스탬프 도감), DL-68(API 연결)에서 공통으로 사용한다.
 */
export function summarizeTravelLogs(logs = []) {
  const byRegion = {}
  for (const region of KOREA_REGIONS) {
    byRegion[region.code] = {
      regionCode: region.code,
      visited: false,
      visitCount: 0,
      firstVisitedDate: null,
      latestVisitedDate: null,
      latestLog: null,
      coverPhotoUrl: null,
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
    bucket.latestLog = bucket.logs[0]
    bucket.latestVisitedDate = bucket.logs[0].visitDate ?? null
    bucket.firstVisitedDate = bucket.logs[bucket.logs.length - 1].visitDate ?? null

    // 대표 사진이 따로 없으면 가장 최근 기록의 첫 번째 사진을 기본 대표 사진으로 사용
    const firstPhotoLog = bucket.logs.find((l) => Array.isArray(l.photos) && l.photos.length > 0)
    bucket.coverPhotoUrl = firstPhotoLog ? firstPhotoLog.photos[0].photoUrl : null
    visitedCount += 1
  }

  const progressPercent = Math.round((visitedCount / TOTAL_REGION_COUNT) * 100)

  return {
    byRegion,
    visitedCount,
    totalCount: TOTAL_REGION_COUNT,
    progressPercent,
  }
}

export function formatVisitDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return ''
  const [y, m, d] = dateStr.split('-')
  if (!y || !m || !d) return dateStr
  return `${Number(y)}년 ${Number(m)}월 ${Number(d)}일`
}
