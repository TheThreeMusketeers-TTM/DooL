import { StyleSheet, View } from 'react-native'
import { clipColor } from './ClipStage.js'

const WIDE_GAP_MAX = 20 // 막대가 이보다 많으면 사이를 좁힌다

/** 위쪽 진행 막대. 클립마다 하나, 찍은 사람 색으로 찬다 */
export default function ClipBars({ clips, index, time }) {
  return (
    <View style={[styles.bars, { gap: clips.length > WIDE_GAP_MAX ? 1 : 4 }]}>
      {clips.map((clip, i) => {
        const ratio = i < index ? 1 : i > index ? 0 : Math.min(1, time / clip.seconds)
        return (
          <View key={clip.id} style={styles.track}>
            <View style={[styles.bar, { width: `${ratio * 100}%`, backgroundColor: clipColor(clip) }]} />
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row' },
  track: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.35)' },
  bar: { height: 4, borderRadius: 2 },
})
