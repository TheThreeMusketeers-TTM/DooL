import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { formatDate } from '../../utils/dday.js'
import QuestionNo from './QuestionNo.js'

/** 질문이 시작하는 자리의 위 여백. 상태가 바뀌어도 질문이 움직이지 않게 같이 쓴다 */
export const QUESTION_TOP = 24

/** 질문 화면 위 56px: 뒤로 + 가운데 번호 + 오른쪽 작은 글 (글자 수). title을 넘기면 번호 대신 제목을 쓴다 */
export function QuestionHeader({ no, title, right, rightLabel, onBack }) {
  return (
    <View style={styles.header}>
      <View style={styles.side}>
        <Pressable onPress={onBack} style={styles.back} hitSlop={6} accessibilityRole="button" accessibilityLabel="뒤로">
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M15 5l-7 7 7 7" />
          </Svg>
        </Pressable>
      </View>
      {title ? (
        <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
          {title}
        </Text>
      ) : (
        <QuestionNo no={no} />
      )}
      <View style={[styles.side, styles.right]}>
        {right && (
          <Text style={styles.rightText} accessibilityLabel={rightLabel} maxFontSizeMultiplier={1.2}>
            {right}
          </Text>
        )}
      </View>
    </View>
  )
}

/** 작은 카테고리 한 줄과 질문, 그 아래 받은 날 '2027.01.01' (아직 모르면 자리만 비워 두어 아래가 밀리지 않게 한다) */
export function QuestionTitle({ caption, content, date }) {
  return (
    <View>
      <Text style={styles.caption}>{caption}</Text>
      <Text style={styles.question} accessibilityRole="header" lineBreakStrategyIOS="hangul-word" maxFontSizeMultiplier={1.4}>
        {content}
      </Text>
      <Text style={styles.date}>{date ? formatDate(date, { weekday: false }) : ' '}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 },
  side: { width: 72 },
  right: { alignItems: 'flex-end', paddingRight: 18 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 14, color: colors.text },
  rightText: { fontSize: 11, color: colors.muted },
  caption: { fontSize: 11, color: colors.primaryText },
  question: { marginTop: 8, fontSize: 22, lineHeight: 31, color: colors.text },
  date: { marginTop: 10, fontSize: 11, lineHeight: 16, color: colors.muted },
})
