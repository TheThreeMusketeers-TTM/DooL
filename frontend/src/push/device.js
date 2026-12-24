import { isRunningInExpoGo } from 'expo'
import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { hasServer } from '../api/client.js'
import { registerPushToken, unregisterPushToken } from '../api/notifications.js'

// 휴대폰 푸시. 안드로이드 Expo Go에는 원격 푸시가 없어서 라이브러리를 아예 불러오지 않는다
const supported = Platform.OS !== 'web' && !(Platform.OS === 'android' && isRunningInExpoGo())
const Notifications = supported ? require('expo-notifications') : null

// 앱을 보고 있을 때 온 푸시도 배너로 보여준다
Notifications?.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
})

let registered = null

/** 권한을 묻고 이 기기를 서버에 등록한다. 안 되는 환경이면 조용히 넘어간다 */
export async function registerDevice() {
  if (!Notifications || !hasServer) return
  try {
    // 안드로이드 13부터는 채널이 있어야 권한을 물을 수 있다
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: '알림', importance: Notifications.AndroidImportance.HIGH })
    }
    let { granted } = await Notifications.getPermissionsAsync()
    if (!granted) ({ granted } = await Notifications.requestPermissionsAsync())
    if (!granted) return
    // projectId는 `eas init`을 하면 app.json에 생긴다
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId: Constants.expoConfig?.extra?.eas?.projectId })
    await registerPushToken(data)
    registered = data
  } catch (e) {
    console.log('푸시 등록을 건너뛰었어요:', e.message)
  }
}

/** 로그아웃할 때 부른다 */
export async function unregisterDevice() {
  if (registered) await unregisterPushToken(registered).catch(() => {})
  registered = null
}

/** 휴대폰 설정에서 알림이 꺼져 있는지 */
export async function isPushBlocked() {
  if (!Notifications) return false
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync()
  return !granted && !canAskAgain
}

/**
 * 푸시를 받거나 눌렀을 때를 알려준다. 눌러서 앱이 켜진 경우도 포함한다
 * @returns {() => void} 구독 해제
 */
export function listenPush({ onReceive, onTap }) {
  if (!Notifications) return () => {}
  const tap = (response) => {
    Notifications.clearLastNotificationResponse()
    onTap(response.notification.request.content.data)
  }
  const last = Notifications.getLastNotificationResponse()
  if (last) tap(last)
  const subscriptions = [Notifications.addNotificationReceivedListener(onReceive), Notifications.addNotificationResponseReceivedListener(tap)]
  return () => subscriptions.forEach((s) => s.remove())
}
