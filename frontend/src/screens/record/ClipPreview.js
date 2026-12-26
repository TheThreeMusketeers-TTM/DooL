import { useEventListener } from 'expo'
import { VideoView, useVideoPlayer } from 'expo-video'
import { useEffect } from 'react'
import { StyleSheet } from 'react-native'

/**
 * 올리기 전에 보는 영상. 끝나면 처음부터 다시 튼다.
 * @param {(seconds: number) => void} props.onLength 영상의 실제 길이를 알았을 때
 */
export default function ClipPreview({ uri, paused, onLength, onFail }) {
  const player = useVideoPlayer(uri, (made) => {
    made.loop = true
    made.play()
  })
  const check = (status) => {
    if (status === 'readyToPlay' && player.duration > 0) onLength(player.duration)
    if (status === 'error') onFail()
  }
  useEffect(() => check(player.status), [player]) // 듣기 시작하기 전에 이미 준비된 경우
  useEventListener(player, 'statusChange', ({ status }) => check(status))
  useEffect(() => {
    if (paused) player.pause()
    else player.play()
  }, [player, paused])
  // 안드로이드 기본(surfaceView)은 둥근 모서리로 잘리지 않고 위에 겹친 글씨를 가릴 수 있다
  return <VideoView player={player} nativeControls={false} contentFit="contain" surfaceType="textureView" style={styles.video} />
}

const styles = StyleSheet.create({
  video: { flex: 1 },
})
