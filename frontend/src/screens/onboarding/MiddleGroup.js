import { StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

const FOOTER_GAP = 12 // AuthLayout의 버튼 영역이 위에 두는 여백
const NOTICE_SPACE = 10 // 버튼 영역의 여백과 합쳐서 안내 한 줄이 들어가는 자리

/**
 * AuthLayout 안에서 제목과 맨 아래 버튼 사이 세로 가운데에 놓이는 묶음.
 * 안내는 묶음 바로 아래 빈자리에 띄워서, 나타나도 묶음이 움직이지 않는다.
 * @param {string|null} props.notice 묶음 아래 오류 안내
 */
export default function MiddleGroup({ notice, children }) {
  return (
    <View style={styles.space}>
      <View>
        {children}
        {notice && (
          <Text style={styles.notice} accessibilityRole="alert" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {notice}
          </Text>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  // 위 여백 = 아래 여백 + 버튼 영역의 여백이라서 제목과 버튼 사이 정가운데가 된다
  space: { flexGrow: 1, justifyContent: 'center', paddingTop: NOTICE_SPACE + FOOTER_GAP, paddingBottom: NOTICE_SPACE },
  notice: { position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 5, fontSize: 13, color: colors.danger, textAlign: 'center' },
})
