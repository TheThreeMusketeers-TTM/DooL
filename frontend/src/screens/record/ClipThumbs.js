import { Image } from 'expo-image'
import { createVideoPlayer } from 'expo-video'
import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { fileUrl } from '../../api/client.js'
import { colors } from '../../theme/colors.js'
import { clipColor } from './ClipStage.js'
import { clipDate, clipTime } from './clipGroups.js'

const WIDTH = 52
const GAP = 6
const LOAD_LIMIT_MS = 10_000

// 영상의 첫 장면. 못 받으면 null
async function firstFrame(videoUrl) {
  const player = createVideoPlayer(fileUrl(videoUrl))
  let timer
  try {
    await new Promise((resolve, reject) => {
      const check = (status) => {
        if (status === 'readyToPlay') resolve()
        if (status === 'error') reject(new Error('video'))
      }
      player.addListener('statusChange', ({ status }) => check(status))
      timer = setTimeout(() => reject(new Error('timeout')), LOAD_LIMIT_MS)
      check(player.status)
    })
    const [frame] = await player.generateThumbnailsAsync(0, { maxWidth: WIDTH * 3 })
    return frame ?? null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    player.release()
  }
}

// 재생에 쓸 인터넷을 뺏지 않게 하나씩 받는다. 받은 것은 다시 받지 않는다
function useFirstFrames(clips) {
  const [frames, setFrames] = useState({}) // 클립 id → 그림
  const tried = useRef(new Set())
  const ids = clips.map((clip) => clip.id).join()
  useEffect(() => {
    let alive = true
    const load = async () => {
      for (const { id, videoUrl } of clips) {
        if (!alive) return
        if (!videoUrl || tried.current.has(id)) continue
        const frame = await firstFrame(videoUrl)
        if (!alive) return
        tried.current.add(id)
        if (frame) setFrames((now) => ({ ...now, [id]: frame }))
      }
    }
    load()
    return () => {
      alive = false
    }
  }, [ids])
  return frames
}

/**
 * 클립 썸네일 목록. 첫 장면을 받기 전이나 못 받았을 때는 찍은 사람 색이다.
 * @param {number} props.index 지금 나오는 클립. 테두리로 표시하고 가운데로 온다
 */
export default function ClipThumbs({ clips, index, names, onPick }) {
  const frames = useFirstFrames(clips)
  const scroll = useRef(null)
  const width = useRef(0)

  useEffect(() => {
    scroll.current?.scrollTo({ x: Math.max(0, index * (WIDTH + GAP) - (width.current - WIDTH) / 2), animated: true })
  }, [index])

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={(e) => {
        width.current = e.nativeEvent.layout.width
      }}
      style={styles.list}
      contentContainerStyle={styles.content}
    >
      {clips.map((clip, i) => (
        <Pressable
          key={clip.id}
          onPress={() => onPick(i)}
          accessibilityRole="button"
          accessibilityLabel={`${clipDate(clip)} ${clipTime(clip.minuteOfDay)} ${clip.mine ? names.me : names.partner}의 클립부터 보기`}
          accessibilityState={{ selected: i === index }}
          style={({ pressed }) => [styles.thumb, { backgroundColor: clipColor(clip) }, pressed && styles.pressed]}
        >
          {frames[clip.id] && <Image source={frames[clip.id]} style={styles.image} contentFit="cover" transition={150} />}
          {/* 첫 장면이 보여도 누가 찍었는지 알 수 있게 색 줄을 남긴다 */}
          <View style={[styles.line, { backgroundColor: clipColor(clip) }]} />
          {i === index && <View style={styles.current} />}
        </Pressable>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  list: { flexGrow: 0 },
  content: { flexGrow: 1, gap: GAP },
  thumb: { width: WIDTH, height: 70, borderRadius: 10, overflow: 'hidden' },
  image: { flex: 1 },
  line: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 5 },
  current: { ...StyleSheet.absoluteFill, borderRadius: 10, borderWidth: 3, borderColor: colors.text },
  pressed: { opacity: 0.7 },
})
