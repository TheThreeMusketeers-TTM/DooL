import { Pressable, StyleSheet } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import SendIcon from './SendIcon.js'

/**
 * 답 아래 한 줄. 입력칸처럼 보이지만 버튼이고, 누르면 그 답의 채팅창이 열린다.
 * @param {number|null} props.count 댓글 수. 못 받았으면 null
 * @param {string} props.owner 누구의 답인지 (읽어 주기용)
 * @param {boolean} [props.narrow] 사진 칸 아래처럼 좁은 곳. 말풍선과 글자만 보여 준다
 */
export default function CommentButton({ count, owner, narrow = false, onPress }) {
  const some = count > 0
  const label = some ? `댓글 ${count}개` : count === null ? '댓글 보기' : '댓글 달기'
  const color = some ? colors.primaryText : colors.faint
  return (
    <Pressable onPress={onPress} hitSlop={4} accessibilityRole="button" accessibilityLabel={`${owner}의 답, ${label}`} style={({ pressed }) => [styles.row, narrow && styles.narrow, pressed && styles.pressed]}>
      {(some || narrow) && (
        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M20 4H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h3v4l5-4h8a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z" />
        </Svg>
      )}
      <Text style={[styles.text, { color }]}>{label}</Text>
      {!narrow && <SendIcon color={some ? colors.primary : colors.faint} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { marginTop: 14, minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 6, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  narrow: { marginTop: 2, paddingHorizontal: 4, borderBottomWidth: 0 },
  text: { flex: 1, fontSize: 13 },
  pressed: { opacity: 0.6 },
})
