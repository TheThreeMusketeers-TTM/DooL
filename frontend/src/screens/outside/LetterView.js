import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Text } from '../../components/AppText.js'
import PixelCanvas from '../../components/pixel/PixelCanvas.js'
import { colors } from '../../theme/colors.js'
import { LETTER_PAPER, stretchLetter } from '../../pixel/letterPaper.js'
import { LETTER_SPRITES } from '../../pixel/sprites.js'
import { usePixelImage } from '../../pixel/useComposedImage.js'
import { monthDay, signature } from './letterDate.js'
import { paperKey } from './paperKey.js'

/** 읽는 중인 편지. 지금 화면 위에 편지지 한 장만 떠오른다. 바깥을 누르면 닫힌다 */
export default function LetterView({ letter, to, onClose }) {
  const window = useWindowDimensions()
  const width = Math.min(window.width - 48, 340)
  const scale = width / LETTER_PAPER.width
  const { band, top, textX, textRight, lines: minLines } = LETTER_PAPER

  const key = paperKey(letter.paper)
  const paper = LETTER_SPRITES[key]
  const [textLines, setTextLines] = useState(0)
  const lines = Math.max(minLines, textLines + 2) // 마지막 두 줄은 빈 줄과 보낸 사람
  const next = usePixelImage(`letter|${key}|${lines}`, [paper.source], ([art]) => stretchLetter(art, lines))
  // 긴 편지는 줄 수를 잰 뒤 늘린 그림으로 바뀐다. 그 사이에 종이가 사라지지 않게 앞 그림을 쥐고 있는다
  const last = useRef(null)
  if (next) last.current = next
  const image = last.current

  // 그림과 글이 모두 준비된 뒤에 떠오른다
  const ready = !!image && textLines > 0
  const shown = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (ready) Animated.timing(shown, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(1.3)), useNativeDriver: true }).start()
  }, [ready, shown])
  const close = () => Animated.timing(shown, { toValue: 0, duration: 160, useNativeDriver: true }).start(onClose)

  const line = { color: paper.ink, fontSize: band * scale * 0.5, lineHeight: band * scale }
  const height = image ? image.height() * scale : 0
  const rise = shown.interpolate({ inputRange: [0, 1], outputRange: [40, 0] })
  const grow = shown.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] })

  return (
    <View style={[StyleSheet.absoluteFill, styles.wrap]}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, { opacity: shown }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="편지 닫기" />
      </Animated.View>

      <Animated.View style={[styles.card, { width, opacity: shown, transform: [{ translateY: rise }, { scale: grow }] }]}>
        <Pressable onPress={close} hitSlop={8} style={styles.close} accessibilityRole="button" accessibilityLabel="편지 닫기">
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={{ width, height }}>
            {image && <PixelCanvas image={image} width={image.width()} height={image.height()} scale={scale} />}
            <View style={[styles.writing, { top: top * scale, left: textX * scale, width: (textRight - textX) * scale }]}>
              <Text style={line} allowFontScaling={false} onTextLayout={(e) => setTextLines(e.nativeEvent.lines.length)}>
                <Text style={styles.title}>{letter.title}</Text>
                {`\n${to}에게\n${letter.content}`}
              </Text>
              <Text style={[line, styles.sign, { top: (lines - 1 - textLines) * band * scale }]} allowFontScaling={false}>
                {monthDay(letter.deliveredAt)}, {signature(letter.senderNickname)}
              </Text>
            </View>
          </View>
        </ScrollView>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  dim: { backgroundColor: 'rgba(30, 26, 40, 0.6)' },
  card: { maxHeight: '82%' },
  scroll: { flexGrow: 0 },
  close: { alignSelf: 'flex-end', width: 34, height: 34, marginBottom: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: colors.white },
  closeText: { fontSize: 15, color: colors.text2 },
  writing: { position: 'absolute' },
  title: { color: colors.text },
  sign: { alignSelf: 'flex-end' },
})
