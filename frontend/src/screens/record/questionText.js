export const CATEGORY_LABELS = { VALUES: '가치관', MEMORY: '추억', DAILY: '일상', PHOTO: '사진' }

// 문답 쓰기의 "첫 문장 추천받기". 카테고리마다 정해 둔 문장이고, 고르면 이어서 쓴다
export const FIRST_LINES = {
  VALUES: ['나한테 제일 중요한 건', '예전에는 몰랐는데', '우리 둘이라면'],
  MEMORY: ['아직도 기억나는 건', '말은 안 했는데 사실', '그날 네가 와 줘서'],
  DAILY: ['요즘 나는', '오늘 문득 든 생각인데', '별거 아니지만'],
}

// 받침이 있는 한글로 끝나는지
function endsWithBatchim(name) {
  const code = name.charCodeAt(name.length - 1) - 0xac00
  return code >= 0 && code <= 11171 && code % 28 !== 0
}

/** 이름 뒤의 '은/는'. 한글이 아니면 '는' */
export const withTopic = (name) => `${name}${endsWithBatchim(name) ? '은' : '는'}`

/** '준호와' / '지민과' */
export const withAnd = (name) => `${name}${endsWithBatchim(name) ? '과' : '와'}`
