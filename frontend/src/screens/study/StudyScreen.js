import { useEffect, useRef, useState } from 'react'
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors, floatShadow } from '../../theme/colors.js'
import { clock, withTopic } from '../../utils/studyTime.js'
import { PetBubble } from '../home/PetEffects.js'
import TopBar from '../home/TopBar.js'
import BoardSummary from './BoardSummary.js'
import CorkPopup from './CorkPopup.js'
import StudyScene from './StudyScene.js'
import { STUDY_SPOTS } from './studyShapes.js'
import useStudy from './useStudy.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const TAG_BOX = 120
// 낮·밤 화면에서 같아야 장면 크기가 안 바뀌어 전환이 끊기지 않는다
const BAR_HEIGHT = 56 // 탭바보다 조금 높게. 누를 버튼이 들어간다
const FADE_MS = 350

function TimerTag({ seconds, style }) {
  return (
    <View style={[styles.abs, styles.tagBox, style]} pointerEvents="none">
      <View style={styles.tag}>
        <View style={styles.dot} />
        <Text style={styles.tagText}>{clock(seconds)}</Text>
      </View>
    </View>
  )
}

// 장면 위에 겹치는 타이머 이름표. 공부 중인 사람만 붙는다
function timerTags(study, at) {
  return ['me', 'partner'].map((who) => {
    if (!study[who].studying) return null
    const p = at(STUDY_SPOTS[who].tag.x, STUDY_SPOTS[who].tag.y)
    return <TimerTag key={who} seconds={study[who].session} style={{ left: p.left - TAG_BOX / 2, top: p.top - 24 }} />
  })
}

/** 공부방. 공부하는 동안에는 화면 전체가 타이머로 바뀌고 다른 화면으로 갈 수 없다 */
export default function StudyScreen({ visible, me, partner, pet, coins, hasUnread, onPressCoin, onPressBuyCoin, onClose, startWithCork }) {
  const insets = useSafeAreaInsets()
  const study = useStudy(visible)
  const [bubble, setBubble] = useState(null)
  const [corkOpen, setCorkOpen] = useState(false)
  const [hidden, setHidden] = useState(false) // 그만하기가 안 될 때 타이머는 두고 화면만 닫은 상태
  const asking = useRef(false) // 확인 창이 떠 있는 동안 앱에 다시 들어와도 겹쳐 띄우지 않는다
  const focus = study.me.studying && !hidden
  const barPad = Math.max(insets.bottom, 8)
  const dim = useRef(new Animated.Value(0)).current
  const light = dim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })

  useEffect(() => {
    Animated.timing(dim, { toValue: focus ? 1 : 0, duration: FADE_MS, useNativeDriver: true }).start()
  }, [dim, focus])

  useEffect(() => {
    if (visible && startWithCork) setCorkOpen(true)
  }, [visible, startWithCork])

  useEffect(() => {
    if (!visible) {
      setBubble(null)
      setHidden(false)
      setCorkOpen(false)
    }
  }, [visible])

  const start = () => {
    setHidden(false)
    study.start().catch(() => showDialog('시작하지 못했어요', '잠시 뒤에 다시 눌러 주세요'))
  }
  const stop = () =>
    study.stop().catch(() =>
      showDialog('멈추지 못했어요', '타이머는 계속 흐르고 있어요', [
        { text: '화면만 닫기', onPress: () => setHidden(true) },
        { text: '다시 시도', onPress: stop },
      ]),
    )

  const discard = () =>
    study.discard().catch(() =>
      showDialog('지우지 못했어요', '타이머는 계속 흐르고 있어요', [
        { text: '저장', onPress: stop },
        { text: '다시 시도', onPress: discard },
      ]),
    )
  const answer = (action) => {
    asking.current = false
    action()
  }
  // 취소 버튼이 없어 둘 중 하나를 골라야 닫힌다. 지우기는 되돌릴 수 없어 한 번 더 묻는다
  const askStale = (seconds) => {
    const time = `${Math.floor(seconds / 3600)}시간 ${Math.floor((seconds % 3600) / 60)}분`
    showDialog('타이머가 오래 켜져 있었어요', `${time} 동안 켜져 있었어요.\n이 시간을 저장할까요?`, [
      {
        text: '기록 지우기',
        onPress: () =>
          showDialog('이번 기록을 지울까요?', `${time}은 되돌릴 수 없어요`, [
            { text: '돌아가기', style: 'cancel', onPress: () => askStale(seconds) },
            { text: '지우기', style: 'destructive', onPress: () => answer(discard) },
          ]),
      },
      { text: '저장', onPress: () => answer(stop) },
    ])
  }

  useEffect(() => {
    if (!study.staleSeconds) return
    if (!asking.current) {
      asking.current = true
      askStale(study.staleSeconds)
    }
    study.clearStale()
  }, [study.staleSeconds])

  const say = () => {
    const text = study.partner.studying ? `${withTopic(partner.name)} 벌써 공부 중이야!` : '오늘도 같이 공부하자!'
    setBubble({ id: Date.now(), text })
  }

  const overlay = (at, scale) => {
    const { board } = STUDY_SPOTS
    const petHead = at(STUDY_SPOTS.pet.x + 9, STUDY_SPOTS.pet.y + 4)
    return (
      <>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: light }]} pointerEvents={focus ? 'none' : 'box-none'}>
          <BoardSummary
            board={study.board}
            names={{ me: me.name, partner: partner.name }}
            scale={scale}
            style={[styles.abs, at(board.x, board.y), { width: board.w * scale, height: board.h * scale }]}
            onPress={() => setCorkOpen(true)}
          />
        </Animated.View>
        {/* 공부 중 화면에서는 내 시간이 위에 크게 나와서 내 이름표는 뺀다 */}
        {timerTags(focus ? { me: { studying: false }, partner: study.partner } : study, at)}
        {bubble && !focus && (
          <View style={[styles.abs, petHead]} pointerEvents="none">
            <PetBubble key={bubble.id} text={bubble.text} lift={8} />
          </View>
        )}
      </>
    )
  }

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={() => !focus && onClose()}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.night, { opacity: dim }]} pointerEvents="none" />

        <Animated.View style={{ opacity: light }} pointerEvents={focus ? 'none' : 'auto'}>
          <TopBar coins={coins} hasUnread={hasUnread} onPressCoin={onPressCoin} onPressBuyCoin={onPressBuyCoin} />
        </Animated.View>

        <View style={styles.stage}>
          <StudyScene
            me={me}
            partner={partner}
            pet={pet}
            seated={{ me: study.me.studying, partner: study.partner.studying }}
            dim={dim}
            onPressPet={focus ? undefined : say}
            overlay={overlay}
          />
          {!focus && (
            <Pressable onPress={onClose} hitSlop={6} style={styles.home} accessibilityRole="button" accessibilityLabel="방으로">
              <PixelIcon name="door" width={20} />
              <Text style={styles.homeText}>방으로</Text>
            </Pressable>
          )}
        </View>

        <View style={[styles.bar, !focus && styles.dayBar, { height: BAR_HEIGHT + barPad, paddingBottom: barPad }]}>
          {focus ? (
            <Pressable onPress={stop} disabled={study.busy} style={[styles.stop, study.busy && styles.off]} accessibilityRole="button">
              <Text style={styles.stopText}>그만하기</Text>
            </Pressable>
          ) : (
            <View style={styles.dayBottom}>
              <View style={styles.today}>
                <Text style={styles.barLabel}>오늘 공부 시간</Text>
                <Text style={styles.barTime}>{study.loaded ? clock(study.me.today) : '-:--:--'}</Text>
              </View>
              {study.failed && !study.loaded ? (
                <Pressable onPress={study.reload} style={styles.start} accessibilityRole="button">
                  <Text style={styles.startText}>다시 불러오기</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={study.me.studying ? stop : start}
                  disabled={!study.loaded || study.busy}
                  style={[styles.start, (!study.loaded || study.busy) && styles.off]}
                  accessibilityRole="button"
                >
                  <Text style={styles.startText}>{study.me.studying ? '그만하기' : '시작하기'}</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        {focus && (
          <Text style={[styles.hint, { bottom: BAR_HEIGHT + barPad + 8 }]} pointerEvents="none">
            공부하는 동안에는 다른 화면을 쓸 수 없어요
          </Text>
        )}

        <Animated.View style={[styles.focusTop, { top: insets.top + 10, opacity: dim }]} pointerEvents="none">
          {focus && (
            <>
              <Text style={styles.lock}>공부 중</Text>
              <Text style={styles.big}>{clock(study.me.session)}</Text>
              <Text style={styles.todayLine}>오늘 공부 시간 {clock(study.me.today)}</Text>
            </>
          )}
        </Animated.View>

        <CorkPopup
          visible={corkOpen && !focus}
          board={study.board}
          names={{ me: me.name, partner: partner.name }}
          onChanged={study.reloadBoard}
          onClose={() => setCorkOpen(false)}
        />
      </View>
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  night: { backgroundColor: '#3B3660' },
  stage: { flex: 1 },
  abs: { position: 'absolute' },
  tagBox: { width: TAG_BOX, alignItems: 'center' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(30, 26, 40, 0.75)' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#69DB7C' },
  tagText: { fontSize: 12, color: colors.white, fontVariant: ['tabular-nums'] },
  home: { position: 'absolute', top: 8, right: 16, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingLeft: 9, paddingRight: 12, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.94)', ...floatShadow },
  homeText: { fontSize: 13, color: colors.primaryText },
  bar: { justifyContent: 'center', paddingHorizontal: 18 },
  dayBar: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, backgroundColor: colors.white },
  dayBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  barLabel: { fontSize: 11, color: colors.text2 },
  today: { gap: 1 },
  barTime: { fontSize: 26, lineHeight: 30, color: colors.primaryText, fontVariant: ['tabular-nums'] },
  start: { minWidth: 116, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, borderRadius: 12, backgroundColor: colors.primary },
  startText: { fontSize: 14, color: colors.white },
  off: { opacity: 0.5 },
  focusTop: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 6 },
  lock: { fontSize: 12, color: colors.white, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.16)' },
  big: { fontSize: 60, lineHeight: 68, color: colors.white, fontVariant: ['tabular-nums'] },
  todayLine: { fontSize: 14, color: '#E0DBF6', fontVariant: ['tabular-nums'] },
  hint: { position: 'absolute', left: 0, right: 0, fontSize: 12, color: '#F0ECFB', textAlign: 'center' },
  stop: { minHeight: 42, justifyContent: 'center', borderRadius: 14, alignItems: 'center', backgroundColor: colors.white },
  stopText: { fontSize: 14, color: colors.primaryText },
})
