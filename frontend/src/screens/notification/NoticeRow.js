import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors } from '../../theme/colors.js'
import { timeAgo } from './timeAgo.js'

const KINDS = {
  LETTER: { label: '편지', icon: 'mail', tint: '#FDEBF0' },
  STUDY: { label: '공부', icon: 'study', tint: '#EEECF9' },
  BET: { label: '내기', icon: 'bang', tint: '#FFF3D6' },
  PET: { label: '펫', icon: 'heart', tint: '#FFEAF1' },
}
const OTHER = { label: '알림', icon: 'bang', tint: colors.lineSoft }

// 알림 한 줄. 안 읽은 것은 바탕색과 빨간 점으로 구분하고, 고르는 중에는 체크 표시가 나온다. compact는 팝업용
export default function NoticeRow({ item, onPress, onLongPress, selecting, selected, compact }) {
  const { label, icon, tint } = KINDS[item.type] ?? OTHER
  const fresh = !item.readAt

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={[styles.row, compact && styles.rowSmall, fresh && styles.fresh]}
      accessibilityRole={selecting ? 'checkbox' : 'button'}
      accessibilityState={selecting ? { checked: selected } : undefined}
    >
      {selecting && <View style={[styles.check, selected && styles.checked]}>{selected && <Text style={styles.mark}>✓</Text>}</View>}
      <View style={[styles.chip, compact && styles.chipSmall, { backgroundColor: tint }]}>
        <PixelIcon name={icon} width={compact ? 17 : 20} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.label, compact && styles.labelSmall]}>
          {label} · {timeAgo(item.createdAt)}
        </Text>
        <Text style={[styles.message, compact && styles.messageSmall, !fresh && styles.seen]} numberOfLines={compact ? 1 : 2}>
          {item.message}
        </Text>
      </View>
      {fresh && !selecting && <View style={styles.dot} accessibilityLabel="안 읽음" />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 13 },
  fresh: { backgroundColor: '#F8F7FD' },
  check: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  checked: { borderColor: colors.primary, backgroundColor: colors.primary },
  mark: { fontSize: 12, lineHeight: 15, color: colors.white },
  chip: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 3 },
  label: { fontSize: 11, color: colors.muted },
  message: { fontSize: 14, lineHeight: 20, color: colors.text },
  seen: { color: colors.muted },
  rowSmall: { gap: 11, paddingHorizontal: 16, paddingVertical: 11 },
  chipSmall: { width: 34, height: 34, borderRadius: 17 },
  labelSmall: { fontSize: 10 },
  messageSmall: { fontSize: 13, lineHeight: 18 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.danger },
})
