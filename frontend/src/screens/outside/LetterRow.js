import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import { colors } from '../../theme/colors.js'

// 편지 한 통. 우체통 팝업과 편지함이 같이 쓴다
export default function LetterRow({ icon, title, note, preview, right, highlight, onPress }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[styles.row, highlight && styles.fresh]} accessibilityRole={onPress ? 'button' : undefined}>
      <PixelIcon name={icon} width={35} />
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.note} numberOfLines={1}>
          {note}
        </Text>
        {!!preview && (
          <Text style={styles.preview} numberOfLines={2}>
            {preview}
          </Text>
        )}
      </View>
      {right}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 12, marginBottom: 8, borderRadius: 14, backgroundColor: '#F7F6FB' },
  fresh: { backgroundColor: colors.primarySoft, borderWidth: 2, borderColor: colors.primaryLine },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 14, color: colors.text },
  note: { fontSize: 12, color: colors.muted },
  preview: { marginTop: 3, fontSize: 13, lineHeight: 18, color: colors.text2 },
})
