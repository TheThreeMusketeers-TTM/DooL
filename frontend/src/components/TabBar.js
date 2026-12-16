import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors } from '../theme/colors.js'
import LineIcon from './icons/LineIcon.js'

export const TABS = [
  { key: 'home', label: '홈' },
  { key: 'record', label: '기록' },
  { key: 'calendar', label: '캘린더' },
  { key: 'travel', label: '여행' },
  { key: 'my', label: '마이' },
]

// 하단 탭바. 탭 화면을 이동시키는 일은 내비게이션을 붙일 때 한다.
export default function TabBar({ current = 'home', onPressTab }) {
  const insets = useSafeAreaInsets()

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]} accessibilityRole="tablist">
      {TABS.map((tab) => {
        const on = tab.key === current
        const color = on ? colors.primaryText : colors.faint
        return (
          <Pressable
            key={tab.key}
            style={styles.tab}
            onPress={() => onPressTab?.(tab)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={tab.label}
          >
            <LineIcon name={tab.key} size={22} color={color} />
            <Text style={[styles.label, { color }, on && styles.labelOn]}>{tab.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingTop: 8,
    paddingHorizontal: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    backgroundColor: colors.white,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  label: { fontSize: 11, fontWeight: '600' },
  labelOn: { fontWeight: '700' },
})
