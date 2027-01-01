// 로그인·가입 실패 안내 문구. 서버 에러 코드(ApiError.code) → 화면에 보일 말
const MESSAGES = {
  NETWORK: '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요',
  LOGIN_FAILED: '이메일 또는 비밀번호가 맞지 않아요',
  EMAIL_ALREADY_EXISTS: '이미 가입된 이메일이에요',
  INVALID_PASSWORD_FORMAT: '8자 이상, 영문과 숫자를 섞어 주세요',
  REQUIRED_TERMS_NOT_AGREED: '필수 약관에 동의해 주세요',
  UNAUTHORIZED: '다시 로그인해 주세요',
  INVALID_TOKEN: '다시 로그인해 주세요',
  EXPIRED_TOKEN: '로그인이 만료됐어요. 다시 로그인해 주세요',
  INVALID_RESET_CODE: '인증 코드가 맞지 않아요',
  RESET_CODE_EXPIRED: '인증 코드 시간이 지났어요. 새 코드를 받아 주세요',
  RESET_CODE_LOCKED: '인증 코드를 5번 틀렸어요. 새 코드를 받아 주세요',
  RESET_CODE_SEND_LIMIT: '코드는 1분에 한 번, 하루 5번까지 받을 수 있어요',
  INVALID_RESET_TOKEN: '시간이 지났어요. 처음부터 다시 해 주세요',
  MAIL_NOT_CONFIGURED: '지금은 메일을 보낼 수 없어요. 잠시 후 다시 시도해 주세요',
  START_DATE_IN_FUTURE: '사귄 날은 오늘보다 뒤일 수 없어요',
  ALREADY_COUPLED: '이미 커플로 연결돼 있어요. 앱을 다시 켜 주세요',
  INVITE_CODE_NOT_FOUND: '없는 코드예요. 다시 확인해 주세요',
  INVITE_CODE_EXPIRED: '만료된 코드예요. 짝꿍에게 새 코드를 받아 주세요',
  INVITE_CODE_ALREADY_USED: '이미 사용된 코드예요',
  CANNOT_CONNECT_SELF: '내 코드로는 연결할 수 없어요',
  PARTNER_ALREADY_COUPLED: '상대가 이미 다른 사람과 연결돼 있어요',
  FILE_TOO_LARGE: '사진이 너무 커요. 다른 사진으로 골라 주세요',
  UNSUPPORTED_FILE_TYPE: '올릴 수 없는 사진이에요. 다른 사진으로 골라 주세요',
  SOCIAL_NOT_READY: '아직 준비 중이에요. 이메일로 시작해 주세요',
  INVALID_SOCIAL_TOKEN: '로그인 정보를 확인하지 못했어요. 다시 로그인해 주세요',
  SOCIAL_PROVIDER_ERROR: '로그인 서비스에 연결하지 못했어요. 잠시 후 다시 시도해 주세요',
  SOCIAL_LOGIN_NOT_CONFIGURED: '지금은 이 방법으로 로그인할 수 없어요',
}

export function authErrorMessage(error) {
  return MESSAGES[error?.code] ?? '잠시 후 다시 시도해 주세요'
}
