import { hasServer, request } from './client.js'
import { useMockPaper } from './shop.js'

// 편지. 서버 주소가 없으면 앱 안의 가짜 데이터로 동작한다

const DAY = 24 * 60 * 60 * 1000
// 'YYYY-MM-DDTHH:mm:ss' (이 기기 시각). 서버가 주는 모양과 같다
const localTime = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19)
const fromNow = (days) => localTime(new Date(Date.now() + days * DAY))

const letter = (id, days, paper, title, content, read = true) => ({
  id,
  senderNickname: '준호',
  title,
  content,
  paper,
  deliveredAt: fromNow(days),
  readAt: read ? fromNow(days) : null,
})

const mock = {
  letters: [
    letter(3, 0, 'letter-heart', '눈 오면 같이 걷자', '민지야, 오늘도 수고했어.\n주말에 눈 오면 같이 걷자. 따뜻하게 입고 나와!', false),
    letter(2, -7, null, '시험 끝!', '오늘 시험 보느라 고생했어. 푹 쉬어'),
    letter(1, -12, 'letter-snow', '400일 축하해', '400일 축하해! 앞으로도 잘 부탁해'),
  ],
  coming: [7, 15].map((daysLeft, i) => ({ id: 10 + i, senderNickname: '준호', deliverOn: fromNow(daysLeft).slice(0, 10), daysLeft })),
}

/**
 * 우체통. @returns {Promise<{ unread: Letter[], coming: Coming[], read: Letter[] }>}
 * Letter = { id, senderNickname, title, content, paper: string|null, deliveredAt, readAt }, Coming = { id, senderNickname, deliverOn, daysLeft }
 */
export async function fetchMailbox() {
  if (hasServer) return request('GET', '/api/letters')
  return { unread: mock.letters.filter((l) => !l.readAt), coming: mock.coming, read: mock.letters.filter((l) => l.readAt) }
}

/** 편지를 열고 읽음으로 바꾼다. @returns {Promise<Letter>} */
export async function readLetter(id) {
  if (hasServer) return request('POST', `/api/letters/${id}/read`)
  mock.letters = mock.letters.map((l) => (l.id === id ? { ...l, readAt: l.readAt ?? fromNow(0) } : l))
  return mock.letters.find((l) => l.id === id)
}

/** 상대에게 편지를 보낸다. deliverOn('YYYY-MM-DD')이 없으면 바로 도착한다. @returns {Promise<{ id, deliverAt }>} */
export async function sendLetter({ title, content, paper, deliverOn }) {
  if (hasServer) return request('POST', '/api/letters', { title, content, paper, deliverOn })
  useMockPaper(paper)
  // 상대에게 가는 편지라 내 우체통에는 나타나지 않는다
  return { id: Date.now(), deliverAt: deliverOn ? `${deliverOn}T00:00:00` : fromNow(0) }
}
