import { useEffect, useState } from 'react'
import { Animated, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { saveStartDate } from '../../api/couple.js'
import { Text } from '../../components/AppText.js'
import { PixelPet } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { parseDateString, toDateString } from '../../utils/calendar.js'
import { ddayCount, todayKST } from '../../utils/dday.js'
import { useHardwareBack } from '../../utils/useHardwareBack.js'
import { useReduceMotion } from '../../utils/useReduceMotion.js'
import { useWave } from '../../utils/useWave.js'
import AuthButton from '../auth/AuthButton.js'
import AuthHeader from '../auth/AuthHeader.js'
import { authErrorMessage } from '../auth/authMessages.js'
import CancelSignup, { useCancelSignup } from './CancelSignup.js'
import DateWheel, { WHEEL_ROW } from './DateWheel.js'

// 사귄 날짜 (온보딩 첫 화면). 디자인 "완전 최종 · 사귄 날짜"를 바탕으로 한다.
// 스크롤 없이 한 화면에 맞추고, 제목은 위에, 휠·카드 묶음은 제목과 버튼 사이 세로 가운데에 둔다.
// 여기서 정한 날짜는 내 회원 정보에 저장됐다가, 커플로 연결될 때 서버가 두 사람 날짜를 합친다 (코드 만든 사람 우선).

const FIRST_YEAR = 2000
const NOTICE_SPACE = 40 // 카드와 버튼 사이에 늘 비워 두는 안내 자리
const TOP_MIN = 16 // 제목과 휠 사이 최소 간격
const LATER_NOTICE_MS = 1500 // "나중에 정할게요" 안내를 보여 주는 시간

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const pad2 = (n) => String(n).padStart(2, '0')
const lastDayOf = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate()

/** 고른 년·월·일을 실제로 있는 오늘까지의 날짜로 맞추고, 각 휠에서 고를 수 있는 값을 구한다 */
function resolve(picked, today) {
  const { year } = picked
  const thisYear = year === today.year
  const lastMonth = thisYear ? today.month : 12
  const month = Math.min(picked.month, lastMonth)
  const lastDay = thisYear && month === today.month ? today.day : lastDayOf(year, month)
  const day = Math.min(picked.day, lastDay)
  return { year, month, day, years: range(FIRST_YEAR, today.year), months: range(1, lastMonth), days: range(1, lastDay) }
}

// 알 그림에서 칠해진 부분 (도트 좌표)
const EGG_SCALE = 3
const EGG = { x: 3, y: 6, w: 12, h: 14 }

/**
 * @param {boolean} props.returning 짝꿍이 탈퇴해서 돌아온 사람인지 (캐릭터가 이미 있다)
 * @param {string|null} props.initial 이미 저장한 날짜 'YYYY-MM-DD'. 커플 연결에서 뒤로 왔을 때 다시 보여 준다
 * @param {(date: string|null) => void} props.onDone 저장했거나(날짜) 나중에 정하기로 했을 때(null)
 * @param {() => void} props.onBack 로그아웃만 하고 로그인으로. 계정은 남아서 다시 로그인하면 이어서 한다
 * @param {() => void} props.onCanceled 가입을 취소해서 계정을 지웠을 때
 * @param {() => void} props.onConnected 가입을 취소하려는데 이미 짝꿍과 연결돼 있을 때
 */
export default function StartDateScreen({ initial = null, returning, onDone, onBack, onCanceled, onConnected }) {
  const insets = useSafeAreaInsets()
  const [todayText] = useState(() => todayKST())
  const today = parseDateString(todayText)
  // 고른 그대로 둔다. 31일을 고르고 2월을 지나 3월로 가면 다시 31일이 된다
  const [picked, setPicked] = useState(() => parseDateString(initial ?? todayText))
  const [saving, setSaving] = useState(false)
  const [leaving, setLeaving] = useState(false) // "나중에 정할게요" 안내를 보여 주는 중
  const [error, setError] = useState(null)
  const [rows, setRows] = useState(5) // 휠에 보이는 칸 수. 작은 폰에서는 3칸
  const bob = useWave(1800, !useReduceMotion())

  const { year, month, day, years, months, days } = resolve(picked, today)
  const date = toDateString(year, month, day)
  const { canceling, askCancel } = useCancelSignup(returning, onCanceled, onConnected)
  const busy = saving || leaving || canceling
  const back = () => !busy && onBack()
  useHardwareBack(back)

  const pick = (key) => (value) => {
    setPicked((cur) => ({ ...cur, [key]: value }))
    setError(null)
  }

  // 안내를 잠깐 보여 준 뒤 넘어간다
  useEffect(() => {
    if (!leaving) return undefined
    const timer = setTimeout(() => onDone(null), LATER_NOTICE_MS)
    return () => clearTimeout(timer)
    // AppRoot가 다시 그려져 onDone이 새로 와도 시간을 처음부터 세지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving])

  /** 저장에 성공하면 true. 실패하면 안내를 띄운다 */
  const save = async (value) => {
    setSaving(true)
    setError(null)
    try {
      await saveStartDate(value)
      return true
    } catch (e) {
      // 그 사이 짝꿍이 내 코드로 연결했다. 커플 연결 화면이 알아채고 연결 완료로 보낸다
      if (e.code === 'ALREADY_COUPLED') onDone(initial)
      else {
        setError(authErrorMessage(e))
        setSaving(false)
      }
      return false
    }
  }

  // 전에 저장한 날짜가 있을 때만 서버에서 비운다
  const later = async () => {
    if (busy) return
    if (initial && !(await save(null))) return
    setSaving(false)
    setError(null)
    setLeaving(true)
  }

  const submit = async () => {
    if (busy) return
    if (await save(date)) onDone(date)
  }

  const footer = (
    <View style={{ paddingBottom: 8 + insets.bottom }}>
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <AuthButton label="다음" onPress={submit} loading={saving} disabled={canceling} />
      <Pressable onPress={later} disabled={busy} style={styles.later} accessibilityRole="button">
        <Text style={styles.laterText}>나중에 정할게요</Text>
      </Pressable>
    </View>
  )

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <AuthHeader onBack={back} right={<CancelSignup returning={returning} onPress={askCancel} disabled={busy} />} />
      <View style={styles.body}>
        <Text style={styles.caption}>짝꿍과 연결하기 전에 미리 정해요</Text>
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          우리 처음 사귄 날
        </Text>
        <Text style={styles.caption}>위아래로 굴려서 골라요</Text>

        <View style={styles.topSpace} />
        <View style={styles.topBalance} />

        {/* 남는 높이가 5칸보다 작으면 이 자리가 줄어들고, 그러면 휠을 3칸으로 바꾼다 */}
        <View style={styles.wheelSlot} onLayout={(e) => setRows(e.nativeEvent.layout.height < WHEEL_ROW * 5 - 1 ? 3 : 5)}>
          <View style={styles.wheels} pointerEvents={busy ? 'none' : 'auto'}>
            <View style={[styles.band, { top: (WHEEL_ROW * (rows - 1)) / 2 }]} />
            <DateWheel rows={rows} style={styles.yearWheel} label="년" values={years} value={year} format={(v) => `${v}년`} onChange={pick('year')} />
            <DateWheel rows={rows} style={styles.wheel} label="월" values={months} value={month} format={(v) => `${pad2(v)}월`} onChange={pick('month')} />
            <DateWheel rows={rows} style={styles.wheel} label="일" values={days} value={day} format={(v) => `${pad2(v)}일`} onChange={pick('day')} />
          </View>
        </View>

        <View style={styles.card}>
          <Animated.View
            style={[styles.egg, { transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }]}
            accessible
            accessibilityRole="image"
            accessibilityLabel="펫 알"
          >
            <PixelPet pet="PENG" level={1} scale={EGG_SCALE} style={styles.eggSprite} />
          </Animated.View>
          <Text style={styles.count}>D+{ddayCount(date, todayText)}</Text>
        </View>

        {/* 카드와 "다음" 버튼 사이 빈 공간. 안내를 그 가운데에 띄운다 */}
        <View style={styles.noticeSlot} pointerEvents="none">
          {leaving && (
            <View style={styles.notice} accessibilityRole="alert" accessibilityLiveRegion="polite">
              <Text style={styles.noticeText} numberOfLines={1} adjustsFontSizeToFit>
                짝꿍과 연결한 뒤 홈에서 정할 수 있어요
              </Text>
            </View>
          )}
        </View>

        {footer}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  body: { flex: 1, paddingTop: 8, paddingHorizontal: 24 },
  // 위 빈 공간(topSpace + topBalance)과 아래 빈 공간(noticeSlot)이 똑같이 늘어나서 그 사이 휠·카드가 가운데에 온다.
  // topBalance는 두 최소 높이의 차이만큼만 먼저 채워진다. 자리가 모자랄 때 줄어드는 것은 휠뿐이다.
  topSpace: { flexGrow: 1, flexBasis: TOP_MIN },
  topBalance: { flexGrow: 1000, maxHeight: NOTICE_SPACE - TOP_MIN },
  caption: { fontSize: 13, color: colors.muted },
  // "우"의 동그라미가 한 도트(2.6px) 안쪽에서 시작해서, 위아래 작은 글과 왼쪽이 맞아 보이게 조금 당긴다
  title: { marginVertical: 8, marginLeft: -2, fontSize: 26, lineHeight: 34, color: colors.text },
  wheelSlot: { flexBasis: WHEEL_ROW * 5, flexShrink: 1, minHeight: WHEEL_ROW * 3, justifyContent: 'center' },
  wheels: { flexDirection: 'row', gap: 4 },
  band: { position: 'absolute', left: 0, right: 0, height: WHEEL_ROW, borderRadius: 14, backgroundColor: colors.primarySoft },
  yearWheel: { flex: 42 },
  wheel: { flex: 26 },
  card: { marginTop: 24, paddingVertical: 14, borderRadius: 24, backgroundColor: colors.primarySoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  count: { fontSize: 36, color: colors.primaryText },
  egg: { width: EGG.w * EGG_SCALE, height: EGG.h * EGG_SCALE },
  eggSprite: { position: 'absolute', left: -EGG.x * EGG_SCALE, top: -EGG.y * EGG_SCALE },
  // 버튼 바로 위에서 끝난다. 안내가 버튼보다 위에 그려지게 한다
  noticeSlot: { flexGrow: 1, flexBasis: NOTICE_SPACE, alignItems: 'center', justifyContent: 'center', zIndex: 1, elevation: 1 },
  notice: { maxWidth: '100%', paddingVertical: 9, paddingHorizontal: 18, borderRadius: 20, backgroundColor: colors.text },
  noticeText: { fontSize: 13, color: colors.white },
  error: { marginBottom: 10, fontSize: 13, color: colors.danger, textAlign: 'center' },
  later: { height: 36, marginTop: 4, alignItems: 'center', justifyContent: 'center' },
  laterText: { fontSize: 12, letterSpacing: 0.6, color: colors.muted },
})
