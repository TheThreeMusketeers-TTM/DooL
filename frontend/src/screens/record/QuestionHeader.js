import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import QuestionNo from './QuestionNo.js'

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

/** 작은 카테고리 한 줄과 질문. done이면(둘 다 답함) 카테고리를 보라색으로 */
export function QuestionTitle({ caption, done = false, content }) {
  return (
    <>
      <Text style={[styles.caption, done && styles.done]}>{caption}</Text>
      <Text style={styles.question} accessibilityRole="header" lineBreakStrategyIOS="hangul-word" maxFontSizeMultiplier={1.4}>
        {content}
      </Text>
    </>
  )
}

const styles = StyleSheet.create({
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 },
  side: { width: 72 },
  right: { alignItems: 'flex-end', paddingRight: 18 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 14, color: colors.text },
  rightText: { fontSize: 11, color: colors.muted },
  caption: { fontSize: 11, color: colors.muted },
  done: { color: colors.primaryText },
  question: { marginTop: 8, fontSize: 22, lineHeight: 31, color: colors.text },
})
