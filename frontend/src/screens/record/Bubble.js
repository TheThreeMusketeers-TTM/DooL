import { StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

/**
 * 대화창의 말풍선 하나. 내 것은 오른쪽, 짝꿍 것은 왼쪽.
 * @param {string} props.time 옆에 작게 보일 시각
 */
export default function Bubble({ content, mine, name, time }) {
  return (
    <View style={[styles.row, mine && styles.rowMine]} accessible accessibilityLabel={`${name}, ${content}, ${time}`}>
      <View style={[styles.bubble, mine ? styles.mine : styles.partner]}>
        <Text style={[styles.text, mine && styles.textMine]} lineBreakStrategyIOS="hangul-word">
          {content}
        </Text>
      </View>
      <Text style={styles.time}>{time}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  rowMine: { flexDirection: 'row-reverse' },
  bubble: { maxWidth: '76%', paddingVertical: 9, paddingHorizontal: 13, borderRadius: 16 },
  mine: { borderBottomRightRadius: 4, backgroundColor: colors.primary },
  partner: { borderBottomLeftRadius: 4, backgroundColor: colors.white },
  text: { fontSize: 14, lineHeight: 21, color: colors.text },
  textMine: { color: colors.white },
  time: { fontSize: 10, color: colors.muted },
})
