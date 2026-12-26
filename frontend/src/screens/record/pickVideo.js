import * as ImagePicker from 'expo-image-picker'

export const MAX_SECONDS = 10
// 폰에서 '10초'로 보이는 영상도 실제로는 10초를 조금 넘는 일이 많다
const SLACK_SECONDS = 0.5

/** 서버가 받는 길이로: 0.1~10초, 소수 첫째 자리 */
export const clipSeconds = (seconds) => Math.min(MAX_SECONDS, Math.max(0.1, Math.round(seconds * 10) / 10))

/**
 * 앨범에서 영상 하나를 고른다. 고른 영상만 받는 시스템 화면이라 권한을 묻지 않는다.
 * 아이폰은 720p mp4로 바꿔서 받는다. 원본(HEVC)은 크고, 짝꿍의 안드로이드에서 안 열릴 수 있다.
 * @returns {Promise<{ uri: string, seconds: number }|null>} 고르지 않고 닫았으면 null
 * @throws {{ code: 'VIDEO_TOO_LONG' }} 10초가 넘을 때. 그 밖의 오류는 영상을 열지 못한 것
 */
export async function pickVideo() {
  const { canceled, assets } = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['videos'],
    videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
  })
  if (canceled || !assets?.length) return null

  const { uri, duration } = assets[0]
  if (!duration) throw new Error('unknown duration')
  const seconds = duration / 1000
  if (seconds > MAX_SECONDS + SLACK_SECONDS) throw Object.assign(new Error('too long'), { code: 'VIDEO_TOO_LONG' })
  return { uri, seconds: clipSeconds(seconds) }
}
