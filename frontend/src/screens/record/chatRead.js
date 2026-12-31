import { File, Paths } from 'expo-file-system'
import { hasServer } from '../../api/client.js'

// 질문마다 어디까지 읽었는지(마지막 말의 id). 채팅 줄의 새 메시지 수에 쓴다.
// 서버에는 읽음 기록이 없어 이 폰에만 남긴다. 한 폰에서 계정을 바꿔도 섞이지 않게 키에 회원 id를 넣는다.
// 가짜 모드의 id는 켤 때마다 새로 매겨져서 파일에 남기지 않는다
const FILE_NAME = 'qna-chat-read.json'

let marks // undefined = 아직 안 읽음

function load() {
  if (marks) return marks
  marks = {}
  if (hasServer) {
    try {
      const file = new File(Paths.document, FILE_NAME)
      if (file.exists) marks = JSON.parse(file.textSync()) ?? {}
    } catch {
      // 읽지 못하면 처음부터 다시 적는다. 새 메시지로 한 번 더 보일 뿐이다
    }
  }
  return marks
}

const keyOf = (detail) => `${detail.me.userId}:${detail.coupleQuestionId}`

/** 아직 읽지 않은 짝꿍 말의 수 */
export function countUnread(detail) {
  const read = load()[keyOf(detail)] ?? 0
  return detail.talk?.filter((it) => it.userId !== detail.me.userId && it.id > read).length ?? 0
}

/** 지금 받은 대화까지 읽은 것으로 남긴다 */
export function markRead(detail) {
  const lastId = detail.talk?.at(-1)?.id
  const read = load()
  if (!lastId || lastId <= (read[keyOf(detail)] ?? 0)) return
  read[keyOf(detail)] = lastId
  if (!hasServer) return
  try {
    new File(Paths.document, FILE_NAME).writeSync(JSON.stringify(read))
  } catch {
    // 남기지 못해도 앱이 켜져 있는 동안은 기억한다
  }
}
