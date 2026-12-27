import { useEventListener } from 'expo'
import { VideoView, useVideoPlayer } from 'expo-video'
import { useEffect, useState } from 'react'
import { ActivityIndicator, AppState, Pressable, StyleSheet, View } from 'react-native'
import { fileUrl } from '../../api/client.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

const TICK_S = 0.1
const HOLD_MS = 200 // 이보다 오래 누르면 넘기지 않고 멈춘다

export const clipColor = (clip) => (clip.mine ? colors.primary : colors.heart)

// 영상 하나. 클립마다 새로 만들어진다
function ClipVideo({ clip, paused, onReady, onTime, onEnd, onFail }) {
  const player = useVideoPlayer(fileUrl(clip.videoUrl), (made) => {
    made.timeUpdateEventInterval = TICK_S
  })
  useEffect(() => {
    if (paused) player.pause()
    else player.play()
  }, [player, paused])
  useEffect(() => {
    if (player.status === 'readyToPlay') onReady() // 듣기 시작하기 전에 이미 준비된 경우
  }, [player])
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'readyToPlay') onReady()
    if (status === 'error') onFail()
  })
  useEventListener(player, 'timeUpdate', ({ currentTime }) => onTime(currentTime))
  useEventListener(player, 'playToEnd', onEnd)
  // 안드로이드 기본(surfaceView)은 모달 안에서 위에 겹친 글씨를 가릴 수 있다
  return <VideoView player={player} nativeControls={false} contentFit="contain" surfaceType="textureView" style={styles.video} />
}

// 가짜 모드에는 영상 파일이 없어서 색 바탕으로 길이만큼 흘러가게 한다
function FakeVideo({ clip, paused, onReady, onTime, onEnd }) {
  const [time, setTime] = useState(0)
  const ended = time >= clip.seconds
  useEffect(onReady, [])
  useEffect(() => {
    if (paused || ended) return undefined
    const timer = setInterval(() => setTime((now) => now + TICK_S), TICK_S * 1000)
    return () => clearInterval(timer)
  }, [paused, ended])
  useEffect(() => {
    onTime(time)
    if (ended) onEnd()
  }, [time])
  return (
    <View style={[styles.fake, { backgroundColor: clipColor(clip) }]}>
      <Text style={styles.message}>{'가짜 모드라 영상이 없어요\n재생 화면 모양만 확인해 주세요'}</Text>
    </View>
  )
}

/**
 * 클립을 스토리처럼 이어서 튼다. 오른쪽을 누르면 다음, 왼쪽을 누르면 이전, 꾹 누르고 있으면 멈춘다.
 * 다음 클립은 뒤에서 미리 준비해 넘어갈 때 끊김을 줄인다.
 * index는 부모가 갖는다. 부모가 다른 클립으로 건너뛸 때는 key도 바꿔서 새로 시작한다.
 * @param {object[]} props.clips 찍은 순서대로
 * @param {boolean} [props.paused] 부모가 멈춰 둘 때
 * @param {(index: number) => void} props.onIndex
 * @param {(seconds: number) => void} props.onTime 지금 클립에서 흐른 시간
 * @param {() => void} props.onFinish 마지막 클립까지 끝났을 때
 */
export default function ClipStage({ clips, index, paused = false, onIndex, onTime, onFinish }) {
  const [round, setRound] = useState(0) // 이미 본 클립을 처음부터 다시 틀 때 바뀐다
  const [states, setStates] = useState({}) // 영상 key → 'READY' | 'FAILED'. 없으면 불러오는 중
  const [held, setHeld] = useState(false) // 꾹 누르고 있는 동안 멈춘다
  const [away, setAway] = useState(false) // 앱을 벗어난 동안 멈춘다

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      setAway(next !== 'active')
      setHeld(false) // 누른 채로 앱을 벗어나면 손을 뗀 것을 모를 수 있다
    })
    return () => sub.remove()
  }, [])

  const keyOf = (clip) => `${clip.id}:${round}`
  const state = states[keyOf(clips[index])]
  const mark = (key, value) => setStates((now) => (now[key] === value ? now : { ...now, [key]: value }))

  const next = () => {
    if (index === clips.length - 1) return onFinish()
    onTime(0)
    onIndex(index + 1)
  }
  const restart = (to) => {
    setRound(round + 1)
    onTime(0)
    onIndex(to)
  }
  const hold = { delayLongPress: HOLD_MS, onLongPress: () => setHeld(true), onPressOut: () => setHeld(false) }

  return (
    <View style={styles.stage}>
      {clips.slice(index, index + 2).map((clip, i) => {
        const key = keyOf(clip)
        const current = i === 0
        if (states[key] === 'FAILED') return null
        const Video = clip.videoUrl ? ClipVideo : FakeVideo
        return (
          <View key={key} style={[styles.layer, !current && styles.waiting]} pointerEvents="none">
            <Video
              clip={clip}
              paused={!current || paused || held || away}
              onReady={() => mark(key, 'READY')}
              onTime={(time) => current && onTime(time)}
              onEnd={() => current && next()}
              onFail={() => mark(key, 'FAILED')}
            />
          </View>
        )
      })}
      <View style={styles.sides}>
        <Pressable onPress={() => restart(Math.max(0, index - 1))} {...hold} accessibilityRole="button" accessibilityLabel="이전 클립" style={styles.previous} />
        <Pressable onPress={next} {...hold} accessibilityRole="button" accessibilityLabel="다음 클립" style={styles.next} />
      </View>
      <View style={styles.cover} pointerEvents="box-none">
        {!state && <ActivityIndicator color={colors.white} />}
        {state === 'FAILED' && (
          <>
            <Text style={styles.message}>영상을 불러오지 못했어요</Text>
            <Pressable onPress={() => restart(index)} accessibilityRole="button" style={styles.retry}>
              <Text style={styles.retryText}>다시 시도</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  stage: { flex: 1 },
  layer: StyleSheet.absoluteFill,
  waiting: { opacity: 0 },
  video: { flex: 1 },
  fake: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 64 },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  message: { fontSize: 13, lineHeight: 21, color: colors.white, textAlign: 'center' },
  // 왼쪽 3분의 1은 이전, 나머지는 다음
  sides: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  previous: { flex: 1 },
  next: { flex: 2 },
  retry: { marginTop: 16, minHeight: 44, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 22, backgroundColor: colors.white },
  retryText: { fontSize: 14, color: colors.text },
})
