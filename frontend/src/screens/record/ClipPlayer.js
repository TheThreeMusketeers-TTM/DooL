import { useState } from 'react'
import { Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import ClipBars from './ClipBars.js'
import ClipStage, { clipColor } from './ClipStage.js'
import { clipTime } from './clipGroups.js'

function OpenPlayer({ clips, names, onClose }) {
  const insets = useSafeAreaInsets()
  const [index, setIndex] = useState(0)
  const [time, setTime] = useState(0)
  const clip = clips[index]
  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.bars}>
          <ClipBars clips={clips} index={index} time={time} />
        </View>
        <View style={styles.head}>
          <View style={[styles.dot, { backgroundColor: clipColor(clip) }]} />
          <Text style={styles.name} numberOfLines={1}>
            {clip.mine ? names.me : names.partner}
          </Text>
          <Text style={styles.time}>{clipTime(clip.minuteOfDay)}</Text>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" style={styles.close}>
            <Text style={styles.closeText}>닫기</Text>
          </Pressable>
        </View>
        <ClipStage clips={clips} index={index} onIndex={setIndex} onTime={setTime} onFinish={onClose} />
      </View>
    </Modal>
  )
}

/**
 * 클립 재생. 여러 개면 찍은 순서대로 이어서 틀고, 다 보면 닫힌다.
 * @param {object[]|null} props.clips null이면 닫혀 있다
 * @param {{ me: string, partner: string }} props.names
 */
export default function ClipPlayer({ clips, ...props }) {
  return clips ? <OpenPlayer clips={clips} {...props} /> : null
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.text },
  bars: { paddingTop: 10, paddingHorizontal: 20 },
  head: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  name: { flexShrink: 1, fontSize: 14, color: colors.white },
  time: { fontSize: 12, color: colors.faint },
  close: { marginLeft: 'auto', minHeight: 44, justifyContent: 'center' },
  closeText: { fontSize: 14, color: colors.white },
})
