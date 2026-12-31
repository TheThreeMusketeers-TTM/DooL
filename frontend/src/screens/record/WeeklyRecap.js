import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Animated, Linking, Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { authErrorMessage } from '../auth/authMessages.js'
import ClipBars from './ClipBars.js'
import ClipStage from './ClipStage.js'
import ClipThumbs from './ClipThumbs.js'
import RecordClip from './RecordClip.js'
import { clipDate, clipLength, shortDate } from './clipGroups.js'
import { saveWeeklyVideo, shareClip } from './saveVideo.js'
import { useSwipeDown } from './useSwipeDown.js'

const ERRORS = {
  ALBUM_DENIED: '앨범 권한이 꺼져 있어 저장하지 못했어요',
  ALBUM_FAILED: '앨범에 저장하지 못했어요. 폰의 남은 공간을 확인해 주세요',
  VIDEO_MAKE_FAILED: '영상을 만들지 못했어요. 다시 눌러 주세요',
  VIDEO_MAKER_UNAVAILABLE: '지금은 영상을 만들 수 없어요. 잠시 후 다시 시도해 주세요',
  NO_WEEKLY_CLIPS: '이번 주에 찍은 클립이 아직 없어요',
  NO_VIDEO: '가짜 모드라 공유할 영상이 없어요',
  SHARE_FAILED: '공유 창을 열지 못했어요. 다시 눌러 주세요',
}
const WORKING = {
  MAKING: '이번 주 영상을 만들고 있어요',
  SAVING: '앨범에 저장하고 있어요',
  SHARING: '공유할 영상을 준비하고 있어요',
}

const REEL = 9 / 16 // 서버가 만드는 릴스의 가로÷세로. 미리보기도 같은 모양이라 저장될 모습 그대로 보인다

// 밝은 영상 위에서도 글씨가 보이게 위아래를 살짝 어둡게 한다
function Shade({ bottom }) {
  return (
    <View style={[styles.shade, bottom ? styles.shadeBottom : styles.shadeTop]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="shade" x1="0" y1={bottom ? 1 : 0} x2="0" y2={bottom ? 0 : 1}>
            <Stop offset="0" stopColor={colors.text} stopOpacity={0.55} />
            <Stop offset="1" stopColor={colors.text} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#shade)" />
      </Svg>
    </View>
  )
}

function Recap({ clips, names, pulling, onHold }) {
  const [index, setIndex] = useState(0)
  const [time, setTime] = useState(0)
  const [take, setTake] = useState(0) // 다른 클립으로 건너뛸 때마다 바뀐다
  const [finished, setFinished] = useState(false)
  const [working, setWorking] = useState(null) // 'MAKING' | 'SAVING' | 'SHARING'
  const [notice, setNotice] = useState(null) // { text, failed, settings }
  const [cardSize, setCardSize] = useState(null) // 자리를 재기 전에는 null
  const job = useRef(null)

  useEffect(() => () => job.current?.abort(), [])

  const clip = clips[index]
  const total = clips.reduce((sum, { seconds }) => sum + seconds, 0)
  const passed = clips.slice(0, index).reduce((sum, { seconds }) => sum + seconds, 0) + Math.min(time, clip.seconds)

  // 남은 자리에 들어가는 가장 큰 9:16
  const fitCard = ({ nativeEvent: { layout } }) => {
    const width = Math.min(layout.width, layout.height * REEL)
    setCardSize({ width, height: width / REEL })
  }
  const jump = (to) => {
    setFinished(false)
    setIndex(to)
    setTime(0)
    setTake(take + 1)
  }
  const work = async (first, run, done) => {
    if (job.current) return
    const { signal } = (job.current = new AbortController())
    setNotice(null)
    setWorking(first)
    try {
      await run(signal)
      if (!signal.aborted && done) setNotice({ text: done })
    } catch (e) {
      if (!signal.aborted) setNotice({ text: ERRORS[e.code] ?? authErrorMessage(e), failed: true, settings: e.code === 'ALBUM_DENIED' })
    }
    if (signal.aborted) return
    job.current = null
    setWorking(null)
  }
  const save = () => work('MAKING', (signal) => saveWeeklyVideo((step) => !signal.aborted && setWorking(step), signal), '앨범에 저장했어요')
  const share = () => work('SHARING', () => shareClip(clip))

  const saving = working === 'MAKING' || working === 'SAVING'
  return (
    <View style={styles.main}>
      <View style={styles.preview} onLayout={fitCard}>
        {cardSize && (
          <View style={[styles.card, cardSize]}>
            <ClipStage
              key={take}
              clips={clips}
              index={index}
              paused={finished || working === 'SHARING' || pulling}
              onHold={onHold}
              onIndex={setIndex}
              onTime={setTime}
              onFinish={() => setFinished(true)}
            />
            <Shade />
            <Shade bottom />
            <View style={styles.top} pointerEvents="none">
              <ClipBars clips={clips} index={index} time={finished ? clip.seconds : time} />
              <View style={styles.who}>
                <View style={styles.dot} />
                <Text style={styles.onVideo} numberOfLines={1}>
                  {clip.mine ? names.me : names.partner} · {clipDate(clip)}
                </Text>
              </View>
            </View>
            <View style={styles.length} pointerEvents="none">
              <Text style={styles.onVideo}>
                {clipLength(finished ? total : passed)} / {clipLength(total)}
              </Text>
            </View>
            {finished && (
              <View style={styles.finished}>
                <Text style={styles.finishedText}>이번 주를 다 봤어요</Text>
                <Pressable onPress={() => jump(0)} accessibilityRole="button" style={({ pressed }) => [styles.again, pressed && styles.pressed]}>
                  <Text style={styles.againText}>다시 보기</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      </View>
      <View style={styles.thumbs}>
        <ClipThumbs clips={clips} index={index} names={names} onPick={jump} />
      </View>
      {/* 안내가 나와도 화면이 움직이지 않게 자리를 늘 비워 둔다 */}
      <View style={styles.notice} accessibilityLiveRegion="polite">
        {(working || notice) && (
          <Text style={[styles.noticeText, notice?.failed && styles.failed]} numberOfLines={2} maxFontSizeMultiplier={1.2}>
            {working ? WORKING[working] : notice.text}
          </Text>
        )}
        {notice?.settings && (
          <Pressable onPress={() => Linking.openSettings()} hitSlop={12} accessibilityRole="button">
            <Text style={styles.link}>설정 열기</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.buttons}>
        <Pressable
          onPress={share}
          disabled={working !== null}
          accessibilityRole="button"
          accessibilityLabel="지금 보는 클립 공유"
          accessibilityState={{ disabled: working !== null }}
          style={({ pressed }) => [styles.button, styles.share, working && styles.off, pressed && styles.pressed]}
        >
          <Text style={styles.shareText}>공유</Text>
        </Pressable>
        <Pressable
          onPress={save}
          disabled={working !== null}
          accessibilityRole="button"
          accessibilityState={{ disabled: working !== null, busy: saving }}
          style={({ pressed }) => [styles.button, styles.save, working === 'SHARING' && styles.off, pressed && styles.pressed]}
        >
          {saving && <ActivityIndicator size="small" color={colors.white} />}
          <Text style={styles.saveText}>{working === 'MAKING' ? '만드는 중' : working === 'SAVING' ? '저장하는 중' : '릴스로 저장'}</Text>
        </Pressable>
      </View>
    </View>
  )
}

/**
 * 주간 몰아보기: 이번 주 두 사람 클립을 이어서 보고, 영상 하나로 저장하거나 지금 보는 클립을 공유한다.
 * @param {{ startDate: string, endDate: string, clips: object[] }} props.week
 * @param {{ me: string, partner: string }} props.names
 * @param {(clip: object) => void} props.onAdded 클립이 없어서 여기서 바로 찍었을 때
 */
export default function WeeklyRecap({ week, names, onAdded, onClose }) {
  const insets = useSafeAreaInsets()
  const [recording, setRecording] = useState(false)
  const down = useSwipeDown(onClose)
  const saved = (clip) => {
    setRecording(false)
    onAdded(clip)
  }
  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }, down.style]} {...down.handlers}>
        <View style={styles.header}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="뒤로" style={styles.back}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M15 5l-7 7 7 7" />
            </Svg>
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">
            WEEKLY · {shortDate(week.startDate)}—{shortDate(week.endDate)}
          </Text>
          <View style={styles.back} />
        </View>
        {week.clips.length > 0 ? (
          <Recap key={week.startDate} clips={week.clips} names={names} pulling={down.pulling} onHold={down.onHold} />
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>이번 주에 찍은 클립이 아직 없어요</Text>
            <Text style={styles.emptyText}>짧은 일상을 찍으면 여기에 모여요</Text>
            <Pressable onPress={() => setRecording(true)} accessibilityRole="button" style={({ pressed }) => [styles.record, pressed && styles.pressed]}>
              <Text style={styles.saveText}>찍으러 가기</Text>
            </Pressable>
          </View>
        )}
      </Animated.View>
      {recording && <RecordClip onSaved={saved} onClose={() => setRecording(false)} />}
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 12, color: colors.text },
  main: { flex: 1, paddingTop: 4, paddingHorizontal: 24, paddingBottom: 18 },
  preview: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 24, overflow: 'hidden', backgroundColor: colors.text },
  shade: { position: 'absolute', left: 0, right: 0 },
  shadeTop: { top: 0, height: 80 },
  shadeBottom: { bottom: 0, height: 56 },
  top: { position: 'absolute', top: 14, left: 14, right: 14 },
  who: { marginTop: 12, marginLeft: 2, flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.white },
  onVideo: { flexShrink: 1, fontSize: 12, color: colors.white },
  length: { position: 'absolute', right: 16, bottom: 14 },
  finished: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: 'rgba(26, 26, 26, 0.6)' },
  finishedText: { fontSize: 15, color: colors.white },
  again: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 22, backgroundColor: colors.white },
  againText: { fontSize: 14, color: colors.text },
  thumbs: { marginTop: 16 },
  notice: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  noticeText: { flexShrink: 1, fontSize: 12, lineHeight: 18, color: colors.text2, textAlign: 'center' },
  failed: { color: colors.danger },
  link: { fontSize: 12, color: colors.text, textDecorationLine: 'underline' },
  buttons: { flexDirection: 'row', gap: 8 },
  button: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 27 },
  share: { width: 110, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  shareText: { fontSize: 15, color: colors.text },
  save: { flex: 1, backgroundColor: colors.text },
  saveText: { fontSize: 15, color: colors.white },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 56 },
  emptyTitle: { fontSize: 16, lineHeight: 24, color: colors.text, textAlign: 'center' },
  emptyText: { marginTop: 6, fontSize: 13, lineHeight: 20, color: colors.muted, textAlign: 'center' },
  record: { marginTop: 24, minHeight: 50, justifyContent: 'center', paddingHorizontal: 32, borderRadius: 25, backgroundColor: colors.text },
  off: { opacity: 0.4 },
  pressed: { opacity: 0.8 },
})
