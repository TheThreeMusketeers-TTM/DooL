import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text, TextInput } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

// 색상(hue) 12가지 + 무채색. 고른 색상마다 밝기 × 진하기 표를 보여준다
const HUES = [0, 20, 35, 50, 90, 140, 170, 195, 215, 250, 285, 320]
const LIGHTS = [88, 76, 64, 52, 40, 28]
const SATS = [90, 62, 38, 18]
const GRAYS = ['#FFFFFF', '#E6E6E6', '#C4C4C4', '#9A9A9A', '#6E6E6E', '#2B2A33']

function hslToHex(h, s, l) {
  s /= 100
  l /= 100
  const k = (n) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase()
}

/** '#RGB' · 'RRGGBB' 등을 '#RRGGBB'로. 올바르지 않으면 null */
export function normalizeHex(text) {
  const clean = String(text).trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(clean)) return '#' + clean.split('').map((c) => c + c).join('').toUpperCase()
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return '#' + clean.toUpperCase()
  return null
}

/**
 * 색을 직접 고르는 아래 시트. 색상을 고르면 그 색의 밝기·진하기 표가 나오고, 색 코드를 바로 적을 수도 있다.
 * @param {string} props.value 처음 색
 * @param {(hex: string) => void} props.onPick '이 색으로' 를 누르면 부른다
 */
export default function ColorPickerSheet({ visible, title, value, onPick, onClose }) {
  const insets = useSafeAreaInsets()
  const [hue, setHue] = useState(HUES[0])
  const [picked, setPicked] = useState(value)
  const [text, setText] = useState(value)

  const onShow = () => {
    setPicked(value)
    setText(value)
  }
  const choose = (hex) => {
    setPicked(hex)
    setText(hex)
  }
  const onType = (t) => {
    setText(t)
    const hex = normalizeHex(t)
    if (hex) setPicked(hex)
  }

  const tones = hue == null ? [GRAYS] : SATS.map((s) => LIGHTS.map((l) => hslToHex(hue, s, l)))

  return (
    <Modal visible={visible} transparent animationType="fade" onShow={onShow} onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="닫기" />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{title}</Text>
            <View style={[styles.current, { backgroundColor: picked }]} />
          </View>

          <View style={styles.hues}>
            {HUES.map((h) => (
              <Pressable key={h} onPress={() => setHue(h)} hitSlop={3} style={styles.hueCell} accessibilityRole="button" accessibilityState={{ selected: hue === h }}>
                <View style={[styles.hue, { backgroundColor: hslToHex(h, 80, 55) }, hue === h && styles.hueOn]} />
              </Pressable>
            ))}
            <Pressable onPress={() => setHue(null)} hitSlop={3} style={styles.hueCell} accessibilityRole="button" accessibilityLabel="무채색" accessibilityState={{ selected: hue == null }}>
              <View style={[styles.hue, styles.gray, hue == null && styles.hueOn]} />
            </Pressable>
          </View>

          <View style={styles.tones}>
            {tones.map((row, r) => (
              <View key={r} style={styles.toneRow}>
                {row.map((c) => {
                  const on = c === picked
                  return (
                    <Pressable key={c} onPress={() => choose(c)} style={styles.toneCell} accessibilityRole="button" accessibilityLabel={`색 ${c}`} accessibilityState={{ selected: on }}>
                      <View style={[styles.tone, { backgroundColor: c }, on && styles.toneOn]} />
                    </Pressable>
                  )
                })}
              </View>
            ))}
          </View>

          <View style={styles.hexRow}>
            <Text style={styles.hexLabel}>색 코드</Text>
            <TextInput
              value={text}
              onChangeText={onType}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={7}
              style={[styles.hexInput, !normalizeHex(text) && styles.hexBad]}
              placeholder="#A0673F"
              placeholderTextColor={colors.faint}
            />
          </View>

          <View style={styles.buttons}>
            <Pressable onPress={onClose} style={[styles.button, styles.cancel]} accessibilityRole="button">
              <Text style={styles.cancelText}>취소</Text>
            </Pressable>
            <Pressable onPress={() => onPick(picked)} style={[styles.button, styles.ok]} accessibilityRole="button">
              <Text style={styles.okText}>이 색으로</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { paddingTop: 20, paddingHorizontal: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.white },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  title: { fontSize: 16, color: colors.text },
  current: { width: 44, height: 28, borderRadius: 8, borderWidth: 1, borderColor: colors.border },

  hues: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  hueCell: { flex: 1, alignItems: 'center' },
  hue: { width: 20, height: 20, borderRadius: 10 },
  gray: { backgroundColor: '#9A9A9A', borderWidth: 1, borderColor: colors.border },
  hueOn: { transform: [{ scale: 1.3 }], borderWidth: 2, borderColor: colors.text },

  tones: { gap: 6 },
  toneRow: { flexDirection: 'row', gap: 6 },
  toneCell: { flex: 1 },
  tone: { height: 34, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  toneOn: { borderWidth: 3, borderColor: colors.primary },

  hexRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  hexLabel: { fontSize: 13, color: colors.muted },
  hexInput: { flex: 1, height: 40, paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.lineSoft, fontSize: 14, color: colors.text },
  hexBad: { color: colors.faint },

  buttons: { flexDirection: 'row', gap: 8, marginTop: 16 },
  button: { flex: 1, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cancel: { backgroundColor: colors.lineSoft },
  cancelText: { fontSize: 15, color: colors.text2 },
  ok: { backgroundColor: colors.primary },
  okText: { fontSize: 15, color: colors.white },
})
