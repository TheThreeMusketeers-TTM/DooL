import { Platform } from 'react-native'

export const ZOOM_STEPS = [1, 2, 5] // 버튼으로 고르는 배율
const MAX_ZOOM = 5
const SNAP = 0.05 // 버튼 배율과 5% 안으로 가까우면 딱 맞춘다

// 아이폰의 기본 뒷면 카메라는 0.5배 초광각에서 시작하는 묶음 렌즈라, 1x · 2x가 실제보다 크게 벌어질 수 있다.
// 일반 렌즈로 고정하면 1x가 늘 기본 카메라의 1x다. 안드로이드는 이 값을 쓰지 않는다.
export const LENS = 'AVCaptureDeviceTypeBuiltInWideAngleCamera'

// 카메라의 zoom은 배율이 아니라 0~1이고, 폰의 최대 배율을 알려 주지 않는다.
// 그래서 흔한 최대 배율로 어림한다. 폰에 따라 2x가 정확히 두 배가 아닐 수 있다.
const PHONE_MAX = { ios: 120, android: 10 }

/** 배율(1~MAX_ZOOM)을 CameraView의 zoom 값으로. 아이폰은 지수, 안드로이드는 비례로 커진다 */
export function zoomValue(scale) {
  if (scale <= 1) return 0
  return Platform.OS === 'ios' ? Math.log(scale) / Math.log(PHONE_MAX.ios) : scale / PHONE_MAX.android
}

/** 손가락으로 벌린 배율을 1~MAX_ZOOM으로 */
export function limitZoom(scale) {
  const step = ZOOM_STEPS.find((it) => Math.abs(scale / it - 1) < SNAP)
  return step ?? Math.min(MAX_ZOOM, Math.max(1, Math.round(scale * 50) / 50))
}

/** 화면에 보일 글: 1x, 1.4x */
export const zoomText = (scale) => `${Math.round(scale * 10) / 10}x`

/** 두 손가락 사이 거리. 손가락이 둘이 아니면 null */
export function pinchDistance({ nativeEvent: { touches } }) {
  if (touches.length !== 2) return null
  const [a, b] = touches
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY)
}
