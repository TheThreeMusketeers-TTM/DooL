// 약관 제목과 내용. 보는 화면(TermsDetail)은 여기 글을 그대로 보여 준다.
// 아직 실제 약관이 없다. 출시 전에 body를 실제 약관 글로 바꿔야 한다

const PREPARING = '약관 내용을 준비하고 있어요'

/** key는 서버 AgreementsRequest와 같다 */
export const TERMS = [
  { key: 'terms', label: '[필수] 이용약관 동의', title: '이용약관', body: PREPARING },
  { key: 'privacy', label: '[필수] 개인정보 수집·이용 동의', title: '개인정보 수집·이용', body: PREPARING },
  { key: 'marketing', label: '[선택] 마케팅 정보 수신 동의', title: '마케팅 정보 수신', body: PREPARING },
]
