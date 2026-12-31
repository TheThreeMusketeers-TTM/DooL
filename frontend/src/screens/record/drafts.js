// 쓰다 만 답과 대화, 고르기만 한 사진. 뒤로 갔다가 다시 열면 이어서 쓴다.
// 앱이 켜져 있는 동안만 남는다. 한 폰에서 계정을 바꿔도 남의 글이 보이지 않게 키에 회원 id를 넣는다.
const drafts = new Map()

export const answerDraftKey = (detail) => `answer:${detail.coupleQuestionId}:${detail.me.userId}`
export const talkDraftKey = (detail) => `talk:${detail.coupleQuestionId}:${detail.me.userId}`

/** 고른 사진 { uri, url }. url은 이미 올렸으면 서버 주소, 아니면 null */
export const loadPhotoDraft = (key) => drafts.get(key) ?? null

export function savePhotoDraft(key, photo) {
  if (photo) drafts.set(key, photo)
  else drafts.delete(key)
}

export const loadDraft = (key) => drafts.get(key) ?? ''

export function saveDraft(key, text) {
  if (text.trim()) drafts.set(key, text)
  else drafts.delete(key)
}
