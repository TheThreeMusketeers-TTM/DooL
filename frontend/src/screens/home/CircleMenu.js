import { useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors } from '../../theme/colors.js'

// 버튼이 뜰 때 아래에서 살짝 올라오며 나타나는 움직임 (튕김 없이). 여러 개도 한꺼번에 뜬다.
const DURATION_MS = 180
const RISE = 8 // 올라오는 거리(dp)

function PopIn({ children }) {
  const progress = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: DURATION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    })
    anim.start()
    return () => anim.stop()
  }, [progress])

  const style = {
    opacity: progress,
    transform: [
      { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [RISE, 0] }) },
      { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
    ],
  }
  return <Animated.View style={style}>{children}</Animated.View>
}

/**
 * 캐릭터·펫 위에 뜨는 동그라미 버튼 묶음. 처음 그려질 때 살짝 올라오며 나타난다.
 * @param {Array<{ key, label, icon?, iconWidth?, art?, count?, countLabel?, onPress }>} props.items
 *   art: 아이콘 대신 넣을 그림
 *   count: 오른쪽 위 숫자 배지. countLabel: 화면 읽기에서 숫자 앞에 붙일 말 (없으면 'N개 남음')
 */
export default function CircleMenu({ items }) {
  return (
    <View style={styles.row}>
      {items.map((item) => (
        <PopIn key={item.key}>
          <Pressable
            onPress={item.onPress}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={
              item.count == null
                ? item.label
                : item.countLabel
                  ? `${item.label}, ${item.countLabel} ${item.count}`
                  : `${item.label}, ${item.count}개 남음`
            }
          >
            <Text style={styles.label}>{item.label}</Text>
            <View style={styles.circle}>
              {item.art ?? <PixelIcon name={item.icon} width={item.iconWidth ?? 24} />}
            </View>
            {item.count != null && (
              <View style={styles.count}>
                <Text style={styles.countText}>{item.count}</Text>
              </View>
            )}
          </Pressable>
        </PopIn>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  item: { alignItems: 'center', gap: 5 },
  pressed: { transform: [{ scale: 0.92 }] },
  label: { fontSize: 11, color: colors.text2 },
  circle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  count: {
    position: 'absolute',
    right: -2,
    bottom: 32,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.coin,
  },
  countText: { fontSize: 10, color: '#6B4B00' },
})
