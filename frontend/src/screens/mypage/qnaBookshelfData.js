/**
 * 1년 서재 — 연간 1일 1문답 책장 데이터·팔레트·유틸 (DL-78).
 *
 * - 기록 탭(frontend/src/api/qna.js)의 문답 데이터 형태(coupleQuestionId, no, date, category, type, content)와
 *   호환되도록 설계해 추후 DL-79(표지 꾸미기·열람 뷰어)와 DL-85(API 연결)에서 그대로 확장한다.
 */

export const BOOKSHELF_COLORS = {
  wallBg: '#F6F1E7',
  wallBorder: '#E5D8C3',
  woodTop: '#DFC29B',
  woodFace: '#C7A072',
  woodShadow: '#A67F53',
  paperEdge: '#FFFDF7',
  paperLine: '#E8E0CE',
}

export const BOOK_COVER_PALETTES = [
  { key: 'lavender', label: '라벤더', cover: '#7B72C4', spine: '#5D53A6', accent: '#EDEAF9', text: '#FFFFFF', ribbon: '#FFD166' },
  { key: 'rose', label: '로즈 핑크', cover: '#E284A3', spine: '#C46284', accent: '#FDECF2', text: '#FFFFFF', ribbon: '#FFF0B8' },
  { key: 'sage', label: '세이지 민트', cover: '#6CA992', spine: '#4F8973', accent: '#EBF7F2', text: '#FFFFFF', ribbon: '#FFD166' },
  { key: 'butter', label: '버터 크림', cover: '#F2D37D', spine: '#D4B055', accent: '#FFF9E8', text: '#4B3C1A', ribbon: '#E284A3' },
  { key: 'sky', label: '스카이 블루', cover: '#6BA4D9', spine: '#4E84B8', accent: '#ECF5FC', text: '#FFFFFF', ribbon: '#FFD166' },
  { key: 'peach', label: '코랄 피치', cover: '#EB9778', spine: '#CC7657', accent: '#FEF1EC', text: '#FFFFFF', ribbon: '#FFF0B8' },
  { key: 'mocha', label: '모카 브라운', cover: '#9B7B65', spine: '#7A5D49', accent: '#F5EFEA', text: '#FFFFFF', ribbon: '#FFD166' },
  { key: 'navy', label: '딥 네이비', cover: '#475580', spine: '#323E63', accent: '#EAEFF8', text: '#FFFFFF', ribbon: '#FFD166' },
]

export const BOOK_STICKER_LIST = [
  { key: 'heart', label: '하트', color: '#FF9EB8' },
  { key: 'star', label: '별', color: '#FFD166' },
  { key: 'clover', label: '클로버', color: '#9BE0B0' },
  { key: 'flower', label: '꽃', color: '#FFB8D0' },
  { key: 'moon', label: '초승달', color: '#FFE38A' },
  { key: 'crown', label: '왕관', color: '#FFD166' },
  { key: 'ribbon', label: '리본', color: '#F7A8C4' },
  { key: 'paw', label: '발바닥', color: '#F5CBA7' },
]

export const QNA_CATEGORY_LABELS = {
  MEMORY: '추억',
  PHOTO: '사진',
  VALUES: '가치관',
  DAILY: '일상',
}

export function getBookPalette(paletteKey) {
  return BOOK_COVER_PALETTES.find((p) => p.key === paletteKey) ?? BOOK_COVER_PALETTES[0]
}

export function getBookSticker(stickerKey) {
  return BOOK_STICKER_LIST.find((s) => s.key === stickerKey) ?? null
}

export function calculateBookProgress(book) {
  const totalTarget = Math.max(1, Number(book?.totalTarget) || 365)
  const completedCount = Math.max(0, Number(book?.completedCount) || 0)
  const percent = Math.min(100, Math.round((completedCount / totalTarget) * 100))
  return {
    completedCount,
    totalTarget,
    percent,
    isCompleted: book?.status === 'ARCHIVED' || completedCount >= totalTarget,
  }
}

export function summarizeBookshelf(books = []) {
  const list = Array.isArray(books) ? books : []
  const totalAnswered = list.reduce((sum, book) => sum + (Number(book?.completedCount) || 0), 0)
  const sortedYears = list.map((b) => Number(b.year) || 0).filter(Boolean).sort((a, b) => b - a)
  return {
    totalBooks: list.length,
    totalAnswered,
    latestYear: sortedYears[0] ?? new Date().getFullYear(),
  }
}

export function filterQnaBooks(books = [], filter = 'all') {
  if (filter === 'active') return books.filter((b) => b.status === 'ACTIVE')
  if (filter === 'archived') return books.filter((b) => b.status === 'ARCHIVED')
  return books
}

export function groupBooksIntoShelves(books = [], perShelf = 3) {
  const shelves = []
  for (let i = 0; i < books.length; i += perShelf) {
    shelves.push(books.slice(i, i + perShelf))
  }
  return shelves
}

export const MAX_BOOK_TITLE_LENGTH = 18
export const MAX_BOOK_SUBTITLE_LENGTH = 30

/** 문답 날짜('YYYY-MM-DD')에서 월 번호(1~12)를 추출한다 */
export function getEntryMonth(entry) {
  if (!entry?.date || typeof entry.date !== 'string') return null
  const parts = entry.date.split('-')
  const month = Number(parts[1])
  return Number.isInteger(month) && month >= 1 && month <= 12 ? month : null
}

/** 책에 담긴 문답들이 존재하는 월 목록을 오래된 월(오름차순, 1월 → 12월) 순으로 반환한다 */
export function getAvailableMonths(entries = []) {
  const monthSet = new Set()
  for (const entry of entries) {
    const m = getEntryMonth(entry)
    if (m != null) monthSet.add(m)
  }
  return [...monthSet].sort((a, b) => a - b)
}

/** 문답 목록을 날짜·질문 번호 오름차순(오래된 순)으로 정렬한다 */
export function sortEntriesAscending(entries = []) {
  const list = Array.isArray(entries) ? [...entries] : []
  return list.sort((a, b) => {
    const dateCmp = String(a?.date ?? '').localeCompare(String(b?.date ?? ''))
    if (dateCmp !== 0) return dateCmp
    return (Number(a?.no) || 0) - (Number(b?.no) || 0)
  })
}

/** 특정 월(null이면 전체)의 문답만 오름차순(오래된 순)으로 필터링한다 */
export function filterEntriesByMonth(entries = [], month = null) {
  const sorted = sortEntriesAscending(entries)
  if (month == null) return sorted
  return sorted.filter((entry) => getEntryMonth(entry) === month)
}

/** 책 표지 수정값 검증 및 정규화 (DL-79) */
export function normalizeBookCoverUpdate(book, { title, subtitle, coverColor, sticker, coverPhotoUrl }) {
  const trimmedTitle = String(title ?? '').trim()
  const trimmedSubtitle = String(subtitle ?? '').trim()
  const safeTitle = trimmedTitle.slice(0, MAX_BOOK_TITLE_LENGTH) || `${book?.year ?? ''} 우리의 문답`.trim()
  const safeSubtitle = trimmedSubtitle.slice(0, MAX_BOOK_SUBTITLE_LENGTH)
  const palette = getBookPalette(coverColor)
  const validSticker = sticker ? (getBookSticker(sticker)?.key ?? null) : null
  const safePhoto = typeof coverPhotoUrl === 'string' && coverPhotoUrl.trim() ? coverPhotoUrl.trim() : null

  return {
    ...book,
    title: safeTitle,
    subtitle: safeSubtitle,
    coverColor: palette.key,
    sticker: validSticker,
    coverPhotoUrl: safePhoto,
  }
}

/**
 * 연간 1일 1문답 책장 초기 목 데이터 (DL-78, DL-79).
 * - '기록 중(ACTIVE)' 책은 항상 현재 연도 1권만 존재하며, 이전 연도 책들은 '보관 완료(ARCHIVED)'로 진열된다.
 * - 진행 중(2026년 39%), 완독(2025년 100%), 부분 완료(2024년 60%) 3가지 상태와
 *   월별 문답 열람 뷰어 테스트용 샘플 문답(사진 질문·답글 포함)을 구성했다.
 */
export function createInitialQnaBooks() {
  return [
    {
      id: 'book-2026',
      year: 2026,
      title: '2026 우리의 문답',
      subtitle: '함께 써 내려가는 세 번째 해',
      status: 'ACTIVE',
      completedCount: 142,
      totalTarget: 365,
      coverColor: 'lavender',
      sticker: 'heart',
      coverPhotoUrl: 'https://picsum.photos/seed/dool-book-2026/400/400',
      startedDate: '2026-01-01',
      latestDate: '2026-12-26',
      entries: [
        {
          coupleQuestionId: 212,
          no: 212,
          date: '2026-12-26',
          category: 'MEMORY',
          type: 'TEXT',
          content: '처음 만난 날 상대의 첫인상은 어땠어요?',
          me: { nickname: '민지', answer: '웃을 때 눈이 사라지는 게 너무 다정해 보였어! 첫날부터 말도 잘 통하고 편했어.' },
          partner: { nickname: '준호', answer: '말투가 차분하고 따뜻해서 처음 본 순간부터 오래 알고 지낸 사람 같았어.' },
          replies: [
            { id: 'r-212-1', author: '민지', text: '지금도 웃을 때 똑같아 ㅎㅎ' },
            { id: 'r-212-2', author: '준호', text: '앞으로도 많이 웃게 해줄게!' },
          ],
        },
        {
          coupleQuestionId: 211,
          no: 211,
          date: '2026-12-25',
          category: 'PHOTO',
          type: 'PHOTO',
          content: '오늘의 하늘을 찍어 주세요',
          me: { nickname: '민지', answer: '크리스마스 노을이 핑크빛이라 바로 찍어뒀어!' },
          partner: { nickname: '준호', answer: '집 가는 길에 구름이 하트 모양 같아서 신기했어.' },
          photoUrl: 'https://picsum.photos/seed/dool-qna-sky/600/450',
          replies: [],
        },
        {
          coupleQuestionId: 210,
          no: 210,
          date: '2026-11-18',
          category: 'VALUES',
          type: 'TEXT',
          content: '다투고 나서 화해할 때 어떻게 해 주면 마음이 풀려요?',
          me: { nickname: '민지', answer: '먼저 손 잡아주면서 차분하게 얘기 꺼내주면 금방 풀려.' },
          partner: { nickname: '준호', answer: '맛있는 거 먹으면서 솔직하게 속마음 말할 때 제일 빨리 풀려!' },
          replies: [{ id: 'r-210-1', author: '준호', text: '앞으로 맛있는 거 꼭 사갈게 약속!' }],
        },
        {
          coupleQuestionId: 184,
          no: 184,
          date: '2026-09-07',
          category: 'DAILY',
          type: 'TEXT',
          content: '요즘 둘이 같이 꼭 해보고 싶은 데이트가 있나요?',
          me: { nickname: '민지', answer: '가을 바다 보러 당일치기 기차 여행 가고 싶어!' },
          partner: { nickname: '준호', answer: '강릉 가서 커피 마시고 해변 산책하기 콜!' },
          replies: [],
        },
        {
          coupleQuestionId: 145,
          no: 145,
          date: '2026-06-14',
          category: 'PHOTO',
          type: 'PHOTO',
          content: '오늘 먹은 것 중 가장 맛있었던 음식은?',
          me: { nickname: '민지', answer: '성수동에서 먹은 바질 파스타랑 소금빵 최고였어!' },
          partner: { nickname: '준호', answer: '나도 소금빵! 다음엔 2개씩 사 먹자.' },
          photoUrl: 'https://picsum.photos/seed/dool-qna-food/600/450',
          replies: [],
        },
        {
          coupleQuestionId: 98,
          no: 98,
          date: '2026-03-21',
          category: 'MEMORY',
          type: 'TEXT',
          content: '올봄에 함께 이루고 싶은 작은 목표 하나는?',
          me: { nickname: '민지', answer: '주말마다 공원 한 바퀴씩 같이 걷기!' },
          partner: { nickname: '준호', answer: '공부방 타이머 주 10시간 채우고 내기 이기기!' },
          replies: [],
        },
      ],
    },
    {
      id: 'book-2025',
      year: 2025,
      title: '2025 빛나는 사계절',
      subtitle: '하루도 빠짐없이 채운 365일',
      status: 'ARCHIVED',
      completedCount: 365,
      totalTarget: 365,
      coverColor: 'rose',
      sticker: 'star',
      coverPhotoUrl: 'https://picsum.photos/seed/dool-book-2025/400/400',
      startedDate: '2025-01-01',
      latestDate: '2025-12-31',
      entries: [
        {
          coupleQuestionId: 365,
          no: 365,
          date: '2025-12-31',
          category: 'MEMORY',
          type: 'TEXT',
          content: '올해 둘이 함께한 순간 중 가장 기억에 남는 하루는?',
          me: { nickname: '민지', answer: '처음 같이 본 첫눈이랑 핫초코 마신 날!' },
          partner: { nickname: '준호', answer: '부산 광안리 드론쇼 보던 밤이 아직도 생생해!' },
          replies: [{ id: 'r-365-1', author: '민지', text: '365일 다 채웠다 우리 최고!!' }],
        },
        {
          coupleQuestionId: 310,
          no: 310,
          date: '2025-10-12',
          category: 'PHOTO',
          type: 'PHOTO',
          content: '가을이 느껴지는 풍경을 찍어 보세요',
          me: { nickname: '민지', answer: '서울숲 은행나무 길 노랗게 물든 날!' },
          partner: { nickname: '준호', answer: '낙엽 밟는 소리 들으면서 걸어서 너무 좋았어.' },
          photoUrl: 'https://picsum.photos/seed/dool-qna-autumn/600/450',
          replies: [],
        },
        {
          coupleQuestionId: 201,
          no: 201,
          date: '2025-07-19',
          category: 'DAILY',
          type: 'TEXT',
          content: '올 한 해 상대에게 가장 고마웠던 순간은?',
          me: { nickname: '민지', answer: '바쁜 와중에도 매일 문답 챙겨서 답해준 거!' },
          partner: { nickname: '준호', answer: '아플 때 죽 사들고 와서 옆에 있어준 날!' },
          replies: [],
        },
      ],
    },
    {
      id: 'book-2024',
      year: 2024,
      title: '2024 첫 번째 이야기',
      subtitle: '설레는 시작과 초록의 기록',
      status: 'ARCHIVED',
      completedCount: 220,
      totalTarget: 366,
      coverColor: 'sage',
      sticker: 'clover',
      coverPhotoUrl: 'https://picsum.photos/seed/dool-book-2024/400/400',
      startedDate: '2024-05-25',
      latestDate: '2024-12-31',
      entries: [
        {
          coupleQuestionId: 220,
          no: 220,
          date: '2024-12-31',
          category: 'DAILY',
          type: 'TEXT',
          content: '요즘 상대방에게 가장 고마웠던 작은 일은?',
          me: { nickname: '민지', answer: '추운 날 주머니에 핫팩 챙겨 넣어준 거!' },
          partner: { nickname: '준호', answer: '시험 전날 응원 편지 써준 거!' },
          replies: [],
        },
        {
          coupleQuestionId: 120,
          no: 120,
          date: '2024-08-15',
          category: 'VALUES',
          type: 'TEXT',
          content: '상대방의 장점 세 가지를 꼽아본다면?',
          me: { nickname: '민지', answer: '다정함, 성실함, 그리고 내 얘기를 끝까지 잘 들어주는 것!' },
          partner: { nickname: '준호', answer: '밝은 에너지, 배려심, 함께 있으면 늘 웃게 해주는 것!' },
          replies: [],
        },
      ],
    },
  ]
}
