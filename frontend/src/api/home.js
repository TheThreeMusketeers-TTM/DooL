import { hasServer, request } from './client.js'

// 서버의 방에는 고르지 않은 color·layer가 null로 온다. 앱은 값이 없는 것으로 다룬다
const roomOf = ({ wall, floor, wallColor, floorColor, furniture }) => ({
  wall,
  floor,
  wallColor,
  floorColor,
  furniture: furniture.map(({ color, layer, ...f }) => ({ ...f, ...(color && { color }), ...(layer && { layer }) })),
})

/**
 * 홈 정보 중 디데이 · 상단바 코인 · 안 읽은 알림 수 · 새 편지 수 · 두 사람의 캐릭터 · 펫 소품 · 방. 서버 주소가 없으면 null (지금 값을 그대로 쓴다)
 * @returns {Promise<{ startedOn: string|null, ddayTitle: string|null, coins, unreadNotifications, newLetters, me: { name, character }, partner: { name, character }, petAccessory, room } | null>}
 */
export async function fetchHome() {
  if (!hasServer) return null
  const home = await request('GET', '/api/home')
  const person = ({ nickname, character }) => ({ name: nickname, character })
  return {
    startedOn: home.dday.startDate,
    ddayTitle: home.dday.ddayTitle,
    coins: home.coins,
    unreadNotifications: home.unreadNotifications,
    newLetters: home.newLetters,
    me: person(home.me),
    partner: person(home.partner),
    petAccessory: home.pet.accessory,
    room: roomOf(home.room),
  }
}

export async function saveRoom(changes) {
  return roomOf(await request('PUT', '/api/rooms/me', changes))
}
