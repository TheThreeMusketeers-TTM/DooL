import { StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import Heart from './Heart.js'

/** 하트와 질문 번호 알약 (♡213) */
export default function QuestionNo({ no }) {
  return (
    <View style={styles.no} accessible accessibilityLabel={`${no}번째 질문`}>
      <Heart size={18} color={colors.primary} />
      <Text style={styles.text}>{no}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  no: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 10,
    paddingRight: 13,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.primaryLine,
    backgroundColor: colors.primarySoft,
  },
  text: { fontSize: 13, color: colors.primaryText },
})
