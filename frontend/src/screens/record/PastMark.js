import { StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import Heart from './Heart.js'

/** 지난 문답 한 줄의 오른쪽 표시. 사진 질문은 '사진' 알약, 글 질문은 하트 (둘 다 답했을 때) */
export default function PastMark({ photo }) {
  if (!photo) return <Heart size={10} color={colors.heart} />
  return (
    <View style={styles.photo}>
      <Text style={styles.photoText} maxFontSizeMultiplier={1.2}>
        사진
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  photo: { minHeight: 18, justifyContent: 'center', paddingHorizontal: 7, borderRadius: 9, backgroundColor: colors.primarySoft },
  photoText: { fontSize: 10, lineHeight: 14, color: colors.primaryText },
})
