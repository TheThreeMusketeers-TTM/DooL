/**
 * 마이페이지 전용 디자인 토큰 및 목(Mock) 데이터 (DL-77).
 *
 * - 백엔드 API 연결(DL-85) 전까지 프로필·커플 정보, DooL Pro 안내, 1년 서재 요약 UI 검증에 사용한다.
 * - 실제 홈 화면에서 전달받은 me/partner/startedOn/ddayTitle/pet 값이 있으면 그 값을 우선 표시한다.
 */

export const MYPAGE_COLORS = {
  bg: '#F8F7F4',
  card: '#FFFFFF',
  border: '#E5E3DD',
  primary: '#7B72C4',
  primaryDark: '#5B49A3',
  primarySoft: '#F1EEF9',
  primaryBorder: '#D5CDF0',
  heart: '#E98AA6',
  heartSoft: '#FDF1F5',
  heartBorder: '#F5CEDB',
  proBg: '#FFFBF0',
  proBorder: '#F2DDA1',
  proAccent: '#C98A1A',
  proBadgeBg: '#FCEBB8',
  textMuted: '#8B8780',
  danger: '#D94848',
}

export const DOOL_PRO_BENEFITS = [
  { key: 'rare_pet', tag: '펫', title: '희귀 펫 분양 & 진화 스킨', desc: '커플만의 특별한 희귀 펫과 한정 진화 스킨을 만나보세요.' },
  { key: 'season_theme', tag: '꾸미기', title: '계절 인테리어 & 테마', desc: '벚꽃·해변·눈·산타 등 사계절 방 테마를 자유롭게 꾸며요.' },
  { key: 'growth_report', tag: '리포트', title: '월간 · 연간 성장 분석 리포트', desc: '우리 커플의 문답·공부·여행 발자취를 한눈에 정리해 드려요.' },
  { key: 'backup', tag: '백업', title: '사진 · 영상 무제한 백업', desc: '여행 사진과 타임랩스 추억을 용량 걱정 없이 안전하게 보관해요.' },
  { key: 'map_plus', tag: '여행', title: '데이트 지도 확장 기능', desc: '더 다채로운 스탬프와 지역별 추억 아카이브를 확장해요.' },
  { key: 'study_plus', tag: '공부방', title: '공부방 상세 통계 & 백색소음', desc: '과목별 집중 리포트와 감성 백색소음 사운드를 지원해요.' },
  { key: 'widget', tag: '위젯', title: '위젯 디자인 확장', desc: '홈 화면을 꾸미는 다양한 도트 커플 위젯을 사용할 수 있어요.' },
  { key: 'advent', tag: '이벤트', title: '30일 어드벤트 캘린더 무료 패스', desc: '매 시즌 열리는 30일 어드벤트 선물을 추가 결제 없이 즐겨요.' },
]

export const MYPAGE_MOCK = {
  email: 'minji@dool.app',
  subscription: {
    plan: 'FREE', // 추후 'FREE' | 'PRO'
    label: '무료 플랜',
    isPro: false,
  },
  librarySummary: {
    qnaBookCount: 2,
    completedQnaCount: 142,
    currentYear: 2026,
    petAlbumMonths: 6,
  },
}

/**
 * 사귄 날짜('YYYY-MM-DD')를 '2025.11.01' 형식으로 포맷한다.
 */
export function formatStartDateDot(startedOn) {
  if (!startedOn || typeof startedOn !== 'string') return '날짜 미설정'
  return startedOn.replaceAll('-', '.')
}

export const NICKNAME_MAX_LENGTH = 8

/**
 * 프로필·애칭 수정 입력값 검증 (DL-81).
 * 백엔드 users.nickname 제약(최대 8자, 공백만 불가)과 일치시킨다.
 */
export function validateProfileInput({ nickname }) {
  const trimmed = String(nickname ?? '').trim()
  if (!trimmed) {
    return { valid: false, error: '애칭을 입력해 주세요.' }
  }
  const charCount = [...trimmed].length
  if (charCount > NICKNAME_MAX_LENGTH) {
    return { valid: false, error: `애칭은 최대 ${NICKNAME_MAX_LENGTH}자까지 입력할 수 있어요.` }
  }
  return { valid: true, error: null, nickname: trimmed }
}

/** 기존 프로필 대비 변경 사항이 있는지 판별한다 */
export function hasProfileChanged(initial, draft) {
  const initName = String(initial?.nickname ?? '').trim()
  const nextName = String(draft?.nickname ?? '').trim()
  return initName !== nextName
}

export const WITHDRAW_CONFIRM_PHRASE = '탈퇴합니다'

export const WITHDRAW_DELETED_ITEMS = [
  '함께 키운 펫과 방 꾸미기 · 인테리어 기록',
  '주고받은 편지, 1일 1문답 책장, 공유 캘린더, 여행 기록',
  '커플이 함께 보유 중인 코인 및 상점 아이템',
]

export const WITHDRAW_CHECKS = [
  {
    key: 'dataLoss',
    label: '커플 연결 해제 및 회원 탈퇴 시 함께 쌓은 모든 기록이 삭제되며 복구할 수 없음을 확인했어요.',
  },
  {
    key: 'partnerNotice',
    label: '내 계정만 즉시 탈퇴되며, 상대방 계정은 삭제되지 않고 커플 미연결 상태로 전환됨을 확인했어요.',
  },
]

/**
 * 2단계 최종 확인 충족 여부 판별 (DL-83).
 * 필수 동의 체크박스를 모두 체크하고 확인 문구('탈퇴합니다')가 정확히 일치해야 true.
 */
export function canConfirmWithdraw({ checkedMap = {}, confirmText = '' } = {}) {
  const allChecked = WITHDRAW_CHECKS.every((item) => Boolean(checkedMap[item.key]))
  const phraseMatched = String(confirmText ?? '').trim() === WITHDRAW_CONFIRM_PHRASE
  return {
    ok: allChecked && phraseMatched,
    allChecked,
    phraseMatched,
  }
}
