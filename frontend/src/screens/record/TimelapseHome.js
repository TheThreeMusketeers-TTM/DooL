import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { hasServer } from '../../api/client.js'
import { fetchTimelapse } from '../../api/timelapse.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { authErrorMessage } from '../auth/authMessages.js'
import ClipClock from './ClipClock.js'
import ClipPlayer from './ClipPlayer.js'
import RecordClip from './RecordClip.js'
import WeekCard from './WeekCard.js'
import WeeklyRecap from './WeeklyRecap.js'
import { DAY_MINUTES, splitByGroup } from './clipGroups.js'

const TICK_MS = 10_000
const CLOCK = { min: 150, max: 420, gap: 8 } // 시계판 크기의 끝과, 위아래로 적어도 남길 틈

// 서버의 지금 시각 '2026-12-26T21:03:30' + 받은 뒤 흐른 시간. 자정을 넘기면 1440 이상이 된다
function minuteNow({ now, fetchedAt }) {
  const [hour, minute, second] = now.slice(11).split(':').map(Number)
  return Math.floor(hour * 60 + minute + (second || 0) / 60 + (Date.now() - fetchedAt) / 60_000)
}

function Count({ color, name, count, picked, faded, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${name} ${count}개, 이 사람 클립만 보기`} accessibilityState={{ selected: picked }} style={[styles.count, faded && styles.faded]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.countText, styles.countName]} numberOfLines={1}>
        {name}
      </Text>
      <Text style={styles.countText}>{count}</Text>
    </Pressable>
  )
}

/**
 * 기록 탭의 "타임랩스": 오늘 클립 시계판, 이번 주 몰아보기 카드, 찍기 버튼.
 * @param {{ name: string, character: object }|null} props.me 못 받았으면 null
 * @param {{ name: string, character: object }|null} props.partner
 * @param {number} [props.fakeTurn] 가짜 상태를 바꿀 때마다 커진다. 화면은 그대로 두고 새로 받는다
 */
export default function TimelapseHome({ me, partner, fakeTurn }) {
  const [data, setData] = useState(null) // fetchTimelapse 결과 + 받은 시각
  const [minute, setMinute] = useState(0)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [playing, setPlaying] = useState(null) // 재생 중인 것 { groups, first }. ClipPlayer 참고
  const [picked, setPicked] = useState(null) // 이 사람 클립만 본다: 'me' | 'partner'. null이면 둘 다
  const [recording, setRecording] = useState(false) // 촬영 화면이 열려 있는지
  const [recap, setRecap] = useState(null) // 열려 있는 주간 몰아보기의 클립들
  const [clockSize, setClockSize] = useState(0) // 자리를 재기 전에는 0
  const latest = useRef(0) // 늦게 온 예전 응답은 버린다

  const load = useCallback(async () => {
    const turn = ++latest.current
    try {
      const next = await fetchTimelapse()
      if (turn !== latest.current) return
      const received = { ...next, now: next.today.now, fetchedAt: Date.now() }
      setData(received)
      setMinute(minuteNow(received))
      setError(null)
    } catch (e) {
      if (turn !== latest.current) return
      setError(e)
      if (!hasServer) setData(null) // 가짜 모드의 오류는 처음부터 못 받은 화면을 보여 준다
    }
    setRefreshing(false)
  }, [])

  // 열 때와 앱으로 돌아올 때 새로 받는다 (짝꿍이 그사이 찍었을 수 있다)
  useEffect(() => {
    load()
    const sub = AppState.addEventListener('change', (state) => state === 'active' && load())
    return () => {
      sub.remove()
      latest.current += 1
    }
  }, [load, fakeTurn])

  // 바늘을 움직이고, 자정이 지나면 새 하루를 받는다
  useEffect(() => {
    if (!data) return undefined
    const timer = setInterval(() => {
      const next = minuteNow(data)
      if (next >= DAY_MINUTES) load()
      setMinute(next % DAY_MINUTES)
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [data, load])

  // 폭에 맞추되, 화면이 낮으면 한 화면에 다 보이게 줄인다
  const fitClock = ({ nativeEvent: { layout } }) => {
    const fit = Math.min(layout.width, layout.height - CLOCK.gap * 2)
    setClockSize(Math.floor(Math.min(CLOCK.max, Math.max(CLOCK.min, fit))))
  }

  const refresh = () => {
    setRefreshing(true)
    load()
  }
  // 방금 올린 클립을 바로 시계판에 놓고, 이어서 새로 받는다
  const added = (clip) => {
    setRecording(false)
    setPicked(null)
    setData((now) => {
      if (!now || now.today.clips.some((it) => it.id === clip.id)) return now // 그사이 새로 받아서 이미 있다
      const { today, week } = now
      return {
        ...now,
        today: { ...today, myCount: today.myCount + 1, clips: [...today.clips, clip] },
        week: week && { ...week, count: week.count + 1, totalSeconds: week.totalSeconds + clip.seconds, clips: [...week.clips, clip] },
      }
    })
    load()
  }
  // 누른 동그라미의 첫 클립부터 튼다. 한 사람만 보고 있으면 그 사람 클립만 이어진다
  const play = ([first], groups) => {
    const clips = data.today.clips.filter((clip) => !picked || clip.mine === (picked === 'me'))
    setPlaying({ groups: splitByGroup(clips, groups), first })
  }
  const retry = () => {
    setError(null)
    load()
  }

  if (!data) {
    return (
      <View style={styles.wait}>
        {error ? (
          <>
            <Text style={styles.waitText} accessibilityRole="alert">
              {authErrorMessage(error)}
            </Text>
            <Pressable onPress={retry} accessibilityRole="button" style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
              <Text style={styles.retryText}>다시 시도</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </View>
    )
  }

  const { today, week } = data
  const names = { me: me?.name ?? '나', partner: partner?.name ?? '짝꿍' }
  const countProps = (who) => ({
    name: names[who],
    picked: picked === who,
    faded: picked !== null && picked !== who,
    onPress: () => setPicked(picked === who ? null : who),
  })
  return (
    <View style={styles.flex}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        <View style={styles.head}>
          {/* 새로 받지 못했다는 안내도 같은 자리에 넣어 시계판이 움직이지 않게 한다 */}
          {error ? (
            <Text style={[styles.caption, styles.notice]} numberOfLines={1} accessibilityRole="alert">
              새로 불러오지 못했어요
            </Text>
          ) : (
            <Text style={styles.caption} numberOfLines={1}>
              오늘 · 24시간
            </Text>
          )}
          <View style={styles.counts}>
            <Count color={colors.primary} {...countProps('me')} count={today.myCount} />
            <Count color={colors.heart} {...countProps('partner')} count={today.partnerCount} />
          </View>
        </View>
        <View style={styles.clock} onLayout={fitClock}>
          <View style={styles.clockCenter}>
            {clockSize > 0 && (
              <ClipClock size={clockSize} clips={today.clips} now={minute} looks={{ me: me?.character, partner: partner?.character }} names={names} picked={picked} onPick={setPicked} onPlay={play} />
            )}
          </View>
        </View>
        <WeekCard week={week} onPress={() => setRecap(week)} />
      </ScrollView>
      <View style={styles.footer}>
        <Pressable onPress={() => setRecording(true)} accessibilityRole="button" style={({ pressed }) => [styles.record, pressed && styles.pressed]}>
          <View style={styles.recordDot} />
          <Text style={styles.recordText}>찍기</Text>
        </Pressable>
      </View>
      <ClipPlayer playing={playing} names={names} onClose={() => setPlaying(null)} />
      {/* 보는 중에 다시 받다가 실패해도 화면이 닫히지 않게, 열 때 받은 것을 남겨 둔다 */}
      {recap && <WeeklyRecap week={week ?? recap} names={names} onAdded={added} onClose={() => setRecap(null)} />}
      {recording && <RecordClip onSaved={added} onClose={() => setRecording(false)} />}
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wait: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 24 },
  waitText: { fontSize: 14, lineHeight: 22, color: colors.text2, textAlign: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 22, backgroundColor: colors.text },
  retryText: { fontSize: 14, color: colors.white },
  content: { flexGrow: 1, paddingTop: 3, paddingHorizontal: 20, paddingBottom: 4 },
  notice: { color: colors.danger },
  head: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  caption: { fontSize: 11, color: colors.muted },
  counts: { flexShrink: 1, marginRight: -6, flexDirection: 'row', justifyContent: 'flex-end', columnGap: 4 },
  // 누르기 쉽게 글씨보다 넓게 잡는다. 오른쪽은 다른 카드 끝에 맞춘다
  count: { flexShrink: 1, minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  countText: { fontSize: 11, color: colors.text },
  countName: { flexShrink: 1 },
  // 남는 높이를 모두 차지한다. 시계는 띄워 놓아서 이 자리의 높이에 영향을 주지 않는다 (그래야 다시 줄어들 수 있다)
  clock: { flex: 1, minHeight: CLOCK.min + CLOCK.gap * 2 },
  clockCenter: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingVertical: 12, paddingHorizontal: 20 },
  record: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 27, backgroundColor: colors.text },
  recordDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.heart },
  recordText: { fontSize: 15, color: colors.white },
  faded: { opacity: 0.35 },
  pressed: { opacity: 0.8 },
})
