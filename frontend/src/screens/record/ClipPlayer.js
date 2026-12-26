import { useEventListener } from 'expo'
import { VideoView, useVideoPlayer } from 'expo-video'
import { useEffect, useState } from 'react'
import { ActivityIndicator, AppState, Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fileUrl } from '../../api/client.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { clipTime } from './clipGroups.js'

const TICK_S = 0.1
const HOLD_MS = 200 // 이보다 오래 누르면 넘기지 않고 멈춘다

const colorOf = (clip) => (clip.mine ? colors.primary : colors.heart)

// 영상 하나. 다음 클립으로 넘어가면 key가 바뀌어 새로 만들어진다
function ClipVideo({ clip, paused, onReady, onTime, onEnd, onFail }) {
  const player = useVideoPlayer(fileUrl(clip.videoUrl), (made) => {
    made.timeUpdateEventInterval = TICK_S
    made.play()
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
    <View style={[styles.fake, { backgroundColor: colorOf(clip) }]}>
      <Text style={styles.message}>{'가짜 모드라 영상이 없어요\n재생 화면 모양만 확인해 주세요'}</Text>
    </View>
  )
}

function OpenPlayer({ clips, names, onClose }) {
  const insets = useSafeAreaInsets()
  const [index, setIndex] = useState(0)
  const [turn, setTurn] = useState(0) // 같은 클립을 처음부터 다시 틀 때 바뀐다
  const [state, setState] = useState('LOADING') // LOADING | PLAYING | FAILED
  const [held, setHeld] = useState(false) // 꾹 누르고 있는 동안 멈춘다
  const [away, setAway] = useState(false) // 앱을 벗어난 동안 멈춘다
  const [time, setTime] = useState(0)
  const clip = clips[index]

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      setAway(next !== 'active')
      setHeld(false) // 누른 채로 앱을 벗어나면 손을 뗀 것을 모를 수 있다
    })
    return () => sub.remove()
  }, [])

  const start = (next) => {
    setIndex(next)
    setTurn(turn + 1)
    setTime(0)
    setState('LOADING')
  }
  // 마지막 다음은 닫고, 처음 이전은 처음부터 다시 튼다
  const next = () => (index === clips.length - 1 ? onClose() : start(index + 1))
  const previous = () => start(Math.max(0, index - 1))
  const hold = { delayLongPress: HOLD_MS, onLongPress: () => setHeld(true), onPressOut: () => setHeld(false) }

  const Video = clip.videoUrl ? ClipVideo : FakeVideo
  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.bars}>
          {clips.map((it, i) => {
            const ratio = i < index ? 1 : i > index ? 0 : Math.min(1, time / it.seconds)
            return (
              <View key={it.id} style={styles.track}>
                <View style={[styles.bar, { width: `${ratio * 100}%`, backgroundColor: colorOf(it) }]} />
              </View>
            )
          })}
        </View>
        <View style={styles.head}>
          <View style={[styles.dot, { backgroundColor: colorOf(clip) }]} />
          <Text style={styles.name} numberOfLines={1}>
            {clip.mine ? names.me : names.partner}
          </Text>
          <Text style={styles.time}>{clipTime(clip.minuteOfDay)}</Text>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" style={styles.close}>
            <Text style={styles.closeText}>닫기</Text>
          </Pressable>
        </View>
        <View style={styles.stage}>
          {state !== 'FAILED' && (
            <Video
              key={`${clip.id}:${turn}`}
              clip={clip}
              paused={held || away}
              onReady={() => setState((now) => (now === 'LOADING' ? 'PLAYING' : now))}
              onTime={setTime}
              onEnd={next}
              onFail={() => setState('FAILED')}
            />
          )}
          <View style={styles.sides}>
            <Pressable onPress={previous} {...hold} accessibilityRole="button" accessibilityLabel="이전 클립" style={styles.previous} />
            <Pressable onPress={next} {...hold} accessibilityRole="button" accessibilityLabel="다음 클립" style={styles.next} />
          </View>
          <View style={styles.cover} pointerEvents="box-none">
            {state === 'LOADING' && <ActivityIndicator color={colors.white} />}
            {state === 'FAILED' && (
              <>
                <Text style={styles.message}>영상을 불러오지 못했어요</Text>
                <Pressable onPress={() => start(index)} accessibilityRole="button" style={styles.retry}>
                  <Text style={styles.retryText}>다시 시도</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  )
}

/**
 * 클립 재생. 여러 개면 찍은 순서대로 이어서 틀고, 다 보면 닫힌다.
 * 오른쪽을 누르면 다음, 왼쪽을 누르면 이전 클립. 꾹 누르고 있으면 멈춘다.
 * @param {object[]|null} props.clips null이면 닫혀 있다
 * @param {{ me: string, partner: string }} props.names
 */
export default function ClipPlayer({ clips, ...props }) {
  return clips ? <OpenPlayer clips={clips} {...props} /> : null
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.text },
  bars: { flexDirection: 'row', gap: 4, paddingTop: 10, paddingHorizontal: 20 },
  track: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.3)' },
  bar: { height: 4, borderRadius: 2 },
  head: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  name: { flexShrink: 1, fontSize: 14, color: colors.white },
  time: { fontSize: 12, color: colors.faint },
  close: { marginLeft: 'auto', minHeight: 44, justifyContent: 'center' },
  closeText: { fontSize: 14, color: colors.white },
  stage: { flex: 1 },
  video: { flex: 1 },
  fake: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 40 },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  message: { fontSize: 13, lineHeight: 21, color: colors.white, textAlign: 'center' },
  // 왼쪽 3분의 1은 이전, 나머지는 다음
  sides: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  previous: { flex: 1 },
  next: { flex: 2 },
  retry: { marginTop: 16, minHeight: 44, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 22, backgroundColor: colors.white },
  retryText: { fontSize: 14, color: colors.text },
})
