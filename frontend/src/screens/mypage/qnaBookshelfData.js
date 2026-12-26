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

/**
 * 연간 1일 1문답 책장 초기 목 데이터 (DL-78).
 * - '기록 중(ACTIVE)' 책은 항상 현재 연도 1권만 존재하며, 이전 연도 책들은 '보관 완료(ARCHIVED)'로 진열된다.
 * - 진행 중(2026년 39%), 완독(2025년 100%), 부분 완료(2024년 60%) 3가지 상태를 한눈에 확인할 수 있게 구성했다.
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
          me: { nickname: '민지', answer: '웃을 때 눈이 사라지는 게 너무 다정해 보였어!' },
          partner: { nickname: '준호', answer: '말투가 차분하고 따뜻해서 첫날부터 편했어.' },
        },
        {
          coupleQuestionId: 211,
          no: 211,
          date: '2026-12-25',
          category: 'PHOTO',
          type: 'PHOTO',
          content: '오늘의 하늘을 찍어 주세요',
          me: { nickname: '민지', answer: '크리스마스 노을이 핑크빛이라 바로 찍었어!' },
          partner: { nickname: '준호', answer: '집 가는 길에 구름이 하트 모양 같더라.' },
          photoUrl: 'https://picsum.photos/seed/dool-qna-sky/600/450',
        },
        {
          coupleQuestionId: 210,
          no: 210,
          date: '2026-12-24',
          category: 'VALUES',
          type: 'TEXT',
          content: '다투고 나서 화해할 때 어떻게 해 주면 마음이 풀려요?',
          me: { nickname: '민지', answer: '먼저 손 잡아주면서 차분하게 얘기 꺼내주면 금방 풀려.' },
          partner: { nickname: '준호', answer: '맛있는 거 먹으면서 솔직하게 속마음 말할 때!' },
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
          partner: { nickname: '준호', answer: '부산 광안리 드론쇼 보던 밤!' },
        },
        {
          coupleQuestionId: 364,
          no: 364,
          date: '2025-12-30',
          category: 'DAILY',
          type: 'TEXT',
          content: '올 한 해 상대에게 가장 고마웠던 순간은?',
          me: { nickname: '민지', answer: '바쁜 와중에도 매일 문답 챙겨서 답해준 거!' },
          partner: { nickname: '준호', answer: '아플 때 죽 사들고 와서 옆에 있어준 날!' },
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
        },
      ],
    },
  ]
}
