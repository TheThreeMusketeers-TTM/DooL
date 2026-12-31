import { useEventListener } from 'expo'
import { VideoView, useVideoPlayer } from 'expo-video'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Animated, AppState, Easing, PanResponder, Pressable, StyleSheet, View } from 'react-native'
import { fileUrl } from '../../api/client.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

const TICK_S = 0.1
const HOLD_MS = 200 // 이보다 오래 누르면 넘기지 않고 멈춘다
const FIT_WAIT_MS = 1500 // 영상이 세로인지 재는 데 이보다 오래 걸리면 기다리지 않는다
// start(dp)만큼 옆으로 움직이면 쓸기로 본다. 폭의 ratio를 넘거나, min(dp)을 넘고 speed보다 빠르면 넘어간다
const SWIPE = { start: 10, ratio: 0.25, speed: 0.3, min: 20, ms: 200 }

export const clipColor = (clip) => (clip.mine ? colors.primary : colors.heart)

const fits = new Map() // 영상 주소 → 'cover' | 'contain'. 한 번 알아낸 것은 다시 재지 않는다

/**
 * 화면을 채울 때 영상을 어떻게 넣을지. 세로 영상은 채우고(cover), 가로 영상은 많이 잘리므로 전체를 보여 준다(contain).
 * 플레이어가 알려 주는 크기는 폰을 세워 찍은 영상도 가로로 나올 수 있어서, 바로 세워져 나오는 첫 장면으로 잰다.
 * @returns {'cover'|'contain'|null} 아직 모르면 null
 */
function useFit(player, videoUrl, fill, loaded) {
  const [fit, setFit] = useState(fill ? (fits.get(videoUrl) ?? null) : 'contain')
  useEffect(() => {
    if (!fill || !loaded || fits.has(videoUrl)) return undefined
    let alive = true
    // 오래 걸리면 대부분인 세로 영상으로 보고 먼저 튼다
    const timer = setTimeout(() => setFit((now) => now ?? 'cover'), FIT_WAIT_MS)
    player
      .generateThumbnailsAsync(0, { maxWidth: 64 })
      .then(([frame]) => {
        if (!frame) throw new Error('no frame')
        const measured = frame.width > frame.height ? 'contain' : 'cover'
        fits.set(videoUrl, measured)
        if (alive) setFit(measured)
      })
      .catch(() => alive && setFit((now) => now ?? 'cover'))
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [player, loaded])
  return fit
}

// 영상 하나. 클립마다 새로 만들어진다
function ClipVideo({ clip, fill, paused, onReady, onTime, onEnd, onFail }) {
  const player = useVideoPlayer(fileUrl(clip.videoUrl), (made) => {
    made.timeUpdateEventInterval = TICK_S
  })
  const [loaded, setLoaded] = useState(false)
  const fit = useFit(player, clip.videoUrl, fill, loaded)
  const ready = loaded && fit !== null
  useEffect(() => {
    if (paused || !fit) player.pause()
    else player.play()
  }, [player, paused, fit])
  useEffect(() => {
    if (player.status === 'readyToPlay') setLoaded(true) // 듣기 시작하기 전에 이미 준비된 경우
  }, [player])
  useEffect(() => {
    if (ready) onReady()
  }, [ready])
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'readyToPlay') setLoaded(true)
    if (status === 'error') onFail()
  })
  useEventListener(player, 'timeUpdate', ({ currentTime }) => onTime(currentTime))
  useEventListener(player, 'playToEnd', onEnd)
  // 안드로이드 기본(surfaceView)은 모달 안에서 위에 겹친 글씨를 가릴 수 있다
  return <VideoView player={player} nativeControls={false} contentFit={fit ?? 'contain'} surfaceType="textureView" style={[styles.video, !fit && styles.waiting]} />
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
 * @param {boolean} [props.fill] 세로 영상으로 화면을 꽉 채운다. 없으면 여백을 두고 전체를 보여 준다
 * @param {(index: number) => void} props.onIndex
 * @param {(seconds: number) => void} props.onTime 지금 클립에서 흐른 시간
 * @param {() => void} props.onFinish 마지막 클립까지 끝났을 때
 * @param {(held: boolean) => void} [props.onHold] 꾹 누르기 시작하거나 뗐을 때
 * @param {(clip: object) => void} [props.onSwipe] 옆으로 쓸어 before나 after로 넘어갔을 때. 없으면 쓸어 넘기기가 꺼진다
 * @param {object} [props.before] 오른쪽으로 쓸면 나올 클립. 없으면 그쪽으로는 움직이지 않는다
 * @param {object} [props.after] 왼쪽으로 쓸면 나올 클립
 */
export default function ClipStage({ clips, index, paused = false, fill = false, onIndex, onTime, onFinish, onHold, onSwipe, before, after }) {
  const [rounds, setRounds] = useState({}) // 클립 id → 본 횟수. 다시 볼 때 처음부터 틀도록 영상을 새로 만든다
  const [states, setStates] = useState({}) // 영상 key → 'READY' | 'FAILED'. 없으면 불러오는 중
  const [held, setHeld] = useState(false) // 꾹 누르고 있는 동안 멈춘다
  const [away, setAway] = useState(false) // 앱을 벗어난 동안 멈춘다
  const [width, setWidth] = useState(0)
  const [page, setPage] = useState(0) // 지금 클립이 놓인 칸. 쓸어 넘길 때마다 옆 칸으로 간다
  const [dragging, setDragging] = useState(false) // 옆으로 끌려 있는 동안 멈춘다
  const slide = useRef(new Animated.Value(0)).current // 늘 -page * width에서 쉰다
  const moving = useRef(false) // dragging과 같지만 바로 바뀐다
  const ended = useRef(false) // 끄는 사이에 영상이 끝났는지

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      setAway(next !== 'active')
      setHeld(false) // 누른 채로 앱을 벗어나면 손을 뗀 것을 모를 수 있다
    })
    return () => sub.remove()
  }, [])

  useEffect(() => {
    onHold?.(held)
  }, [held])

  const clip = clips[index]
  const keyOf = ({ id }) => `${id}:${rounds[id] ?? 0}`
  const state = states[keyOf(clip)]
  const mark = (key, value) => setStates((now) => (now[key] === value ? now : { ...now, [key]: value }))

  // 지금 클립을 떠나거나 처음부터 다시 튼다
  const reset = () => {
    setRounds((now) => ({ ...now, [clip.id]: (now[clip.id] ?? 0) + 1 }))
    onTime(0)
  }
  const next = () => {
    if (moving.current) {
      ended.current = true
      return
    }
    if (index === clips.length - 1) return onFinish()
    reset()
    onIndex(index + 1)
  }
  const restart = (to) => {
    if (moving.current) return
    reset()
    onIndex(to)
  }

  const drag = (dx) => {
    const target = dx < 0 ? after : before
    if (target && !moving.current) {
      moving.current = true
      setDragging(true)
    }
    slide.setValue(-page * width + (target ? Math.max(-width, Math.min(width, dx)) : 0))
  }
  // 손을 떼면 넘기거나 제자리로 돌아온다
  const settle = (dx, speed) => {
    if (!moving.current) return
    const step = dx < 0 ? 1 : -1
    const target = dx < 0 ? after : before
    const far = Math.abs(dx) > width * SWIPE.ratio || (Math.abs(dx) > SWIPE.min && speed * dx > 0 && Math.abs(speed) > SWIPE.speed)
    const go = Boolean(target) && far
    const toValue = -(go ? page + step : page) * width
    Animated.timing(slide, { toValue, duration: SWIPE.ms, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return
      moving.current = false
      setDragging(false)
      if (go) {
        setPage(page + step)
        reset()
        onSwipe(target)
      } else if (ended.current) next()
      ended.current = false
    })
  }

  const latest = useRef(null)
  latest.current = { drag, settle, clip, canSwipe: Boolean(onSwipe) && width > 0 && !held }
  const pan = useRef(null)
  if (!pan.current) {
    let from = null // 쓸기 시작한 클립. 쓸고 있는 사이에 다음 클립으로 넘어갔으면 그 손짓은 버린다
    const same = () => latest.current.clip === from
    pan.current = PanResponder.create({
      // 누르기보다 먼저 가져와야 손을 뗄 때 다음·이전으로 눌리지 않는다
      onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => latest.current.canSwipe && !moving.current && Math.abs(dx) > SWIPE.start && Math.abs(dx) > Math.abs(dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        from = latest.current.clip
      },
      onPanResponderMove: (_, { dx }) => same() && latest.current.drag(dx),
      onPanResponderRelease: (_, { dx, vx }) => latest.current.settle(dx, vx),
      onPanResponderTerminate: () => latest.current.settle(0, 0),
    }).panHandlers
  }

  // 화면에 올려 둘 영상. 쓸면 나올 클립은 지금 영상이 준비된 뒤에 받아서 재생에 쓸 인터넷을 뺏지 않는다
  // 늘 찍은 순서로 둔다. 순서가 바뀌면 재생 중인 영상이 화면에서 떨어졌다 붙으며 깜빡일 수 있다
  const beside = Boolean(onSwipe) && Boolean(state) && width > 0
  const upcoming = clips[index + 1]
  const layers = [
    beside && before && { clip: before, slot: page - 1 },
    { clip, slot: page },
    upcoming && !(beside && upcoming === after) && { clip: upcoming, slot: page, hidden: true },
    beside && after && { clip: after, slot: page + 1 },
  ].filter(Boolean)

  const hold = { delayLongPress: HOLD_MS, onLongPress: () => setHeld(true), onPressOut: () => setHeld(false) }

  return (
    <View style={styles.stage} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)} {...(onSwipe && pan.current)}>
      <Animated.View style={[styles.layer, { transform: [{ translateX: slide }] }]} pointerEvents="none">
        {layers.map((layer) => {
          const key = keyOf(layer.clip)
          const current = layer.clip === clip
          if (states[key] === 'FAILED') return null
          const Video = layer.clip.videoUrl ? ClipVideo : FakeVideo
          return (
            <View key={key} style={[styles.slot, { left: layer.slot * width, right: -layer.slot * width }, layer.hidden && styles.waiting]}>
              <Video
                clip={layer.clip}
                fill={fill}
                paused={!current || paused || held || away || dragging}
                onReady={() => mark(key, 'READY')}
                onTime={(time) => current && onTime(time)}
                onEnd={() => current && next()}
                onFail={() => mark(key, 'FAILED')}
              />
            </View>
          )
        })}
      </Animated.View>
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
  stage: { flex: 1, overflow: 'hidden' },
  layer: StyleSheet.absoluteFill,
  slot: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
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
