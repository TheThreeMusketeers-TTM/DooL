import { Directory, File, Paths } from 'expo-file-system'
import { Asset, requestPermissionsAsync } from 'expo-media-library'
import * as Sharing from 'expo-sharing'
import { ApiError, fileUrl, hasServer } from '../../api/client.js'
import { fetchWeeklyVideo, makeWeeklyVideo } from '../../api/timelapse.js'

const ASK_EVERY_MS = 2000
const WAIT_LIMIT_MS = 10 * 60 * 1000 // 서버는 한 편을 5분 안에 끝내지만, 앞에 다른 커플이 있을 수 있다
const MISSES_ALLOWED = 3 // 만드는 동안 잠깐 끊긴 인터넷은 넘어간다

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const stopIf = (signal) => {
  if (signal?.aborted) throw new ApiError('CANCELED')
}

// 앨범에 넣거나 공유하려면 폰에 파일로 받아야 한다. 지난번에 받은 것은 여기서 지운다
async function download(url) {
  const folder = new Directory(Paths.cache, 'dool-videos')
  if (folder.exists) folder.delete()
  folder.create({ intermediates: true })
  const extension = /\.(mov|m4v|mp4)$/i.exec(url)?.[1].toLowerCase() ?? 'mp4'
  try {
    return await File.downloadFileAsync(fileUrl(url), new File(folder, `DooL.${extension}`))
  } catch {
    throw new ApiError('NETWORK')
  }
}

async function waitForVideo(signal) {
  let video = await makeWeeklyVideo()
  const until = Date.now() + WAIT_LIMIT_MS
  let misses = 0
  while (video.status === 'MAKING') {
    if (Date.now() > until) throw new ApiError('VIDEO_MAKE_FAILED')
    await wait(ASK_EVERY_MS)
    stopIf(signal)
    try {
      video = await fetchWeeklyVideo(video.videoId)
      misses = 0
    } catch (e) {
      misses += 1
      if (e.code !== 'NETWORK' || misses > MISSES_ALLOWED) throw e
    }
  }
  if (video.status !== 'READY') throw new ApiError('VIDEO_MAKE_FAILED')
  return video.url
}

/**
 * 이번 주 클립을 서버에서 영상 하나로 합쳐 앨범에 저장한다. 가짜 모드에서는 저장하는 척만 한다.
 * 실패: ALBUM_DENIED, ALBUM_FAILED, VIDEO_MAKE_FAILED, CANCELED, 서버의 에러 코드
 * @param {(step: 'MAKING'|'SAVING') => void} onStep
 * @param {AbortSignal} signal 멈춰도 서버는 계속 만든다. 다시 부르면 이어서 받는다
 */
export async function saveWeeklyVideo(onStep, signal) {
  // 다 만든 뒤에 거부되면 기다린 시간이 아깝다. 쓰기만 묻는다 (앨범을 읽을 일이 없다)
  if (hasServer && !(await requestPermissionsAsync(true)).granted) throw new ApiError('ALBUM_DENIED')
  stopIf(signal)
  onStep('MAKING')
  const url = await waitForVideo(signal)
  stopIf(signal)
  onStep('SAVING')
  if (!hasServer) return wait(1000)
  const file = await download(url)
  try {
    stopIf(signal)
    await Asset.create(file.uri)
  } catch (e) {
    throw e instanceof ApiError ? e : new ApiError('ALBUM_FAILED')
  } finally {
    file.delete()
  }
}

/** 클립 하나를 공유 창으로. 실패: NO_VIDEO(가짜 모드의 영상 없는 클립), NETWORK, SHARE_FAILED */
export async function shareClip({ videoUrl }) {
  if (!videoUrl) throw new ApiError('NO_VIDEO')
  const uri = videoUrl.startsWith('file:') ? videoUrl : (await download(videoUrl)).uri
  try {
    // 받는 앱이 아직 읽는 중일 수 있어서 파일은 다음에 받을 때 지운다
    await Sharing.shareAsync(uri, { mimeType: /\.mov$/i.test(uri) ? 'video/quicktime' : 'video/mp4' })
  } catch {
    throw new ApiError('SHARE_FAILED')
  }
}
