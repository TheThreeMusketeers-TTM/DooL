import * as SecureStore from 'expo-secure-store'

// 짝꿍이 탈퇴한 뒤 새 짝꿍을 기다리는 중이라는 표시. 앱을 다시 켜도 연결 끊김 화면 대신 연결 대기 화면으로 가게 폰에 적어 둔다.
// 저장소를 쓰지 못해도 화면은 넘어가야 해서 오류는 던지지 않는다. 표시가 없으면 연결 끊김 화면부터 나온다.

const KEY = 'dool.waitingPartner'

let last = Promise.resolve() // 들어갔다 바로 나가도 저장과 지우기가 순서대로 되게 한다
const inOrder = (run) => (last = last.then(run).catch(() => null))

/** 연결 대기 화면에 들어갈 때 */
export const saveWaiting = () => inOrder(() => SecureStore.setItemAsync(KEY, '1'))

/** 뒤로 나가거나 연결됐을 때. 로그아웃·탈퇴는 clearToken이 부른다 */
export const clearWaiting = () => inOrder(() => SecureStore.deleteItemAsync(KEY))

/** @returns {Promise<boolean>} 기다리는 중이었는지 */
export const loadWaiting = async () => (await inOrder(() => SecureStore.getItemAsync(KEY))) === '1'
