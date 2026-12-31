import { useState } from 'react'
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import ClipBars from './ClipBars.js'
import ClipStage, { clipColor } from './ClipStage.js'
import { clipTime } from './clipGroups.js'
import { useSwipeDown } from './useSwipeDown.js'

const SHADE_BELOW = 60 // 이름 줄 아래로 어두움이 더 내려오는 길이

function OpenPlayer({ groups, first, names, onClose }) {
  const insets = useSafeAreaInsets()
  const clips = groups.flat()
  const [index, setIndex] = useState(clips.indexOf(first))
  const [time, setTime] = useState(0)
  const [topHeight, setTopHeight] = useState(0)
  const down = useSwipeDown(onClose)
  const clip = clips[index]
  const place = groups.findIndex((group) => group.includes(clip)) // 지금 보는 동그라미. 위쪽 막대도 이 동그라미 것만 보여 준다
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[styles.screen, down.style]} {...down.handlers}>
        <ClipStage
          clips={clips}
          index={index}
          fill
          paused={down.pulling}
          before={groups[place - 1]?.[0]}
          after={groups[place + 1]?.[0]}
          onIndex={setIndex}
          onSwipe={(to) => setIndex(clips.indexOf(to))}
          onHold={down.onHold}
          onTime={setTime}
          onFinish={onClose}
        />
        {/* 밝은 영상 위에서도 글씨가 보이게 위쪽을 살짝 어둡게 한다 */}
        <View style={[styles.top, { height: topHeight + SHADE_BELOW }]} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.text} stopOpacity={0.65} />
                <Stop offset="1" stopColor={colors.text} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#shade)" />
          </Svg>
        </View>
        <View style={[styles.top, { paddingTop: insets.top }]} onLayout={({ nativeEvent }) => setTopHeight(nativeEvent.layout.height)} pointerEvents="box-none">
          <View style={styles.bars} pointerEvents="none">
            <ClipBars clips={groups[place]} index={groups[place].indexOf(clip)} time={time} />
          </View>
          <View style={styles.head} pointerEvents="box-none">
            <View style={[styles.dot, { backgroundColor: clipColor(clip) }]} />
            <Text style={styles.name} numberOfLines={1}>
              {clip.mine ? names.me : names.partner}
            </Text>
            <Text style={styles.time}>{clipTime(clip.minuteOfDay)}</Text>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" style={styles.close}>
              <Text style={styles.closeText}>닫기</Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    </Modal>
  )
}

/**
 * 오늘 클립 재생. 누른 동그라미의 첫 클립부터 오늘 마지막 클립까지 이어서 틀고 닫힌다.
 * 옆으로 쓸면 동그라미 단위로 건너뛴다: 왼쪽은 다음, 오른쪽은 이전 동그라미의 첫 클립. 아래로 쓸어내리면 닫힌다.
 * @param {{ groups: object[][], first: object }|null} props.playing groups는 찍은 순서대로 동그라미별로 나눈 클립, first는 처음 틀 클립. null이면 닫혀 있다
 * @param {{ me: string, partner: string }} props.names
 */
export default function ClipPlayer({ playing, ...props }) {
  return playing ? <OpenPlayer {...playing} {...props} /> : null
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.text },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  bars: { paddingTop: 10, paddingHorizontal: 20 },
  head: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  name: { flexShrink: 1, fontSize: 14, color: colors.white },
  time: { fontSize: 12, color: colors.white },
  close: { marginLeft: 'auto', minHeight: 44, justifyContent: 'center' },
  closeText: { fontSize: 14, color: colors.white },
})
