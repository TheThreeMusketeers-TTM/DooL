import { useEffect, useMemo, useState } from 'react'
import { Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text, TextInput } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import PixelCanvas from '../../components/pixel/PixelCanvas.js'
import { colors } from '../../theme/colors.js'
import { sendLetter } from '../../api/letters.js'
import { fetchShopItems } from '../../api/shop.js'
import { LETTER_PAPER, TITLE_LIFT } from '../../pixel/letterPaper.js'
import { LETTER_SPRITES } from '../../pixel/sprites.js'
import { WEEKDAY_LABELS, buildMonthGrid, formatYearMonth, parseDateString, shiftMonth } from '../../utils/calendar.js'
import { ddayCount, todayKST } from '../../utils/dday.js'
import { monthDay } from './letterDate.js'
import { paperKey } from './paperKey.js'
import useLetterPaper from './useLetterPaper.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const TITLE_MAX = 30
const CONTENT_MAX = 1000

// 편지지 위에 바로 쓴다. 배치는 읽기 화면(LetterView)과 같다: 줄칸 첫 줄이 제목, 그 아래가 내용
function Paper({ code, width, title, content, onTitle, onContent }) {
  const { band, top, textX, textRight, lines: minLines } = LETTER_PAPER
  const scale = width / LETTER_PAPER.width
  const key = paperKey(code)
  const ink = LETTER_SPRITES[key].ink
  const row = band * scale
  const [contentLines, setContentLines] = useState(1)
  const lines = Math.max(minLines, contentLines + 2) // 제목 줄과 빈 줄 하나
  const image = useLetterPaper(key, lines)
  const line = { color: ink, fontSize: row * 0.5, lineHeight: row }

  return (
    // 그림이 오기 전에도 자리를 잡아 둬서, 글씨만 먼저 뜨거나 아래 내용이 위로 뭉치지 않게 한다
    <View style={{ width, height: (top + lines * band + LETTER_PAPER.height - LETTER_PAPER.bottom) * scale }}>
      {image && <PixelCanvas image={image} width={image.width()} height={image.height()} scale={scale} />}
      <View style={[styles.writing, !image && styles.waiting, { top: top * scale, left: textX * scale, width: (textRight - textX) * scale }]}>
        {/* 줄 수를 재는 안 보이는 글. 입력칸보다 아래에 깔리게 맨 앞에 둔다. 입력칸의 크기는 minHeight가 섞여 나와서 쓰지 않는다 */}
        <Text style={[line, styles.measure]} allowFontScaling={false} onTextLayout={(e) => setContentLines(e.nativeEvent.lines.length)}>
          {content + '\u200b'}
        </Text>
        <TextInput
          value={title}
          onChangeText={onTitle}
          maxLength={TITLE_MAX}
          cursorColor={ink}
          placeholder="제목"
          placeholderTextColor={colors.faint}
          // 안드로이드는 lineHeight를 쓴 글에만 주고 안내 글에는 안 줘서, 쓰는 순간 글씨가 내려간다
          style={[styles.input, line, styles.title, { height: row, fontSize: row * 0.6, marginTop: -TITLE_LIFT * scale, marginBottom: TITLE_LIFT * scale }]}
          allowFontScaling={false}
        />
        <View>
          {/* 안내 글도 쓴 글과 같은 줄에 놓이게 직접 그린다 */}
          {!content && (
            <Text style={[line, styles.hint]} allowFontScaling={false}>
              하고 싶은 말을 적어 주세요
            </Text>
          )}
          <TextInput
            value={content}
            onChangeText={onContent}
            maxLength={CONTENT_MAX}
            cursorColor={ink}
            multiline
            scrollEnabled={false}
            accessibilityLabel="하고 싶은 말을 적어 주세요"
            style={[styles.input, line, { minHeight: row * (lines - 1) }]}
            allowFontScaling={false}
          />
        </View>
      </View>
    </View>
  )
}

function Calendar({ today, selected, onSelect }) {
  const start = parseDateString(selected ?? today)
  const [view, setView] = useState({ year: start.year, month: start.month })
  const cells = useMemo(() => buildMonthGrid(view.year, view.month), [view])
  const move = (delta) => setView(shiftMonth(view.year, view.month, delta))

  return (
    <View style={styles.calendar}>
      <View style={styles.month}>
        <Pressable onPress={() => move(-1)} hitSlop={12} accessibilityRole="button" accessibilityLabel="이전 달">
          <Text style={styles.arrow}>‹</Text>
        </Pressable>
        <Text style={styles.monthText}>{formatYearMonth(view.year, view.month)}</Text>
        <Pressable onPress={() => move(1)} hitSlop={12} accessibilityRole="button" accessibilityLabel="다음 달">
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      </View>
      <View style={styles.days}>
        {WEEKDAY_LABELS.map((day) => (
          <View key={day} style={styles.day}>
            <Text style={styles.weekday}>{day}</Text>
          </View>
        ))}
        {cells.map((cell) => {
          // 도착 날짜는 내일부터
          const disabled = cell.date <= today
          const on = cell.date === selected
          return (
            <Pressable key={cell.date} disabled={disabled} onPress={() => onSelect(cell.date)} style={styles.day} accessibilityRole="button" accessibilityLabel={cell.date} accessibilityState={{ selected: on, disabled }}>
              {cell.inCurrentMonth && (
                <View style={[styles.date, on && styles.dateOn]}>
                  <Text style={[styles.dateText, disabled && styles.past, on && styles.dateTextOn]}>{cell.day}</Text>
                </View>
              )}
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/** 편지 쓰기. 가진 편지지를 골라 쓰고, 바로 보내거나 도착할 날짜를 정해 보낸다 */
function WriteForm({ partner, onClose }) {
  const insets = useSafeAreaInsets()
  const window = useWindowDimensions()
  const today = todayKST()
  const [papers, setPapers] = useState([{ id: 'letter-basic', name: '기본 편지지' }])
  const [paper, setPaper] = useState('letter-basic')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [scheduled, setScheduled] = useState(false)
  const [deliverOn, setDeliverOn] = useState(null)
  const [sending, setSending] = useState(false)
  const [typing, setTyping] = useState(false) // 키보드가 떠 있는지

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true))
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])

  useEffect(() => {
    let current = true
    // 못 받아 와도 기본 편지지로는 쓸 수 있다
    fetchShopItems(today)
      .then((items) => {
        // 영구 소장한 것과 일회용이 남은 것
        const owned = items.filter((it) => it.tab === 'letter' && (it.owned || it.count > 0))
        if (current && owned.length) setPapers(owned.sort((a, b) => a.price - b.price))
      })
      .catch(() => {})
    return () => {
      current = false
    }
  }, [today])

  const ready = title.trim() && content.trim() && (!scheduled || deliverOn) && !sending

  const close = () => {
    if (!title.trim() && !content.trim()) return onClose()
    showDialog('쓰던 편지를 버릴까요?', undefined, [
      { text: '계속 쓰기', style: 'cancel' },
      { text: '버리기', style: 'destructive', onPress: onClose },
    ])
  }

  const send = async () => {
    setSending(true)
    try {
      await sendLetter({ title: title.trim(), content: content.trim(), paper, deliverOn: scheduled ? deliverOn : null })
      showDialog('편지를 보냈어요', scheduled ? `${monthDay(deliverOn)}에 도착해요` : `${partner.name}의 우체통에 넣었어요`)
      onClose()
    } catch (e) {
      setSending(false)
      // 상대가 마지막 일회용 편지지를 먼저 썼을 수 있다
      showDialog('보내지 못했어요', e?.code === 'ITEM_NOT_AVAILABLE' ? '남은 편지지가 없어요. 다른 편지지를 골라 주세요' : '잠시 뒤에 다시 해 주세요')
    }
  }

  const confirm = () =>
    showDialog('편지를 보낼까요?', '보낸 편지는 고치거나 취소할 수 없어요', [
      { text: '더 쓰기', style: 'cancel' },
      { text: '보내기', onPress: send },
    ])

  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      {/* 안드로이드는 창이 키보드만큼 알아서 줄어든다. 여기서 또 줄이면 쓰는 칸이 거의 안 남는다 */}
      <KeyboardAvoidingView style={[styles.screen, { paddingTop: insets.top }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.nav}>
          <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel="뒤로">
            <Text style={styles.back}>‹</Text>
          </Pressable>
          <Text style={styles.heading}>편지 쓰기</Text>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Paper code={paper} width={Math.min(window.width - 32, 360)} title={title} content={content} onTitle={setTitle} onContent={setContent} />

          <Text style={styles.section}>편지지</Text>
          <View style={styles.papers}>
            {papers.map((it) => (
              <Pressable key={it.id} onPress={() => setPaper(it.id)} style={[styles.paper, paper === it.id && styles.paperOn]} accessibilityRole="button" accessibilityState={{ selected: paper === it.id }}>
                <PixelIcon name={`mailOpen_${paperKey(it.id)}`} width={35} />
                <Text style={styles.paperName}>{it.name}</Text>
                {it.count > 0 && !it.owned && <Text style={styles.paperCount}>남은 {it.count}장</Text>}
              </Pressable>
            ))}
          </View>

          <Text style={styles.section}>언제 보낼까요?</Text>
          <View style={styles.when}>
            {[[false, '바로 보내기'], [true, '날짜 정하기']].map(([value, label]) => (
              <Pressable key={label} onPress={() => setScheduled(value)} style={[styles.option, scheduled === value && styles.optionOn]} accessibilityRole="button" accessibilityState={{ selected: scheduled === value }}>
                <Text style={scheduled === value ? styles.optionTextOn : styles.optionText}>{label}</Text>
              </Pressable>
            ))}
          </View>
          {scheduled && <Calendar today={today} selected={deliverOn} onSelect={setDeliverOn} />}
        </ScrollView>

        {/* 안드로이드는 키보드가 뜨면 insets.bottom이 키보드 높이만큼 커져서, 그때는 쓰지 않는다 */}
        <View style={[styles.footer, { paddingBottom: typing ? 12 : Math.max(insets.bottom, 12) }]}>
          {scheduled && (
            <Text style={styles.note}>
              {deliverOn ? `그날까지 ${partner.name}에게는 내용 없이 D-${ddayCount(today, deliverOn) - 1}만 보여요` : '도착할 날짜를 골라 주세요'}
            </Text>
          )}
          <Pressable onPress={confirm} disabled={!ready} style={[styles.send, !ready && styles.off]} accessibilityRole="button">
            <Text style={styles.sendText}>{scheduled && deliverOn ? `${monthDay(deliverOn)}에 보내기` : '보내기'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <DialogHost />
    </Modal>
  )
}

// 열 때마다 빈 편지에서 시작한다
export default function WriteLetter({ visible, ...props }) {
  return visible ? <WriteForm {...props} /> : null
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  back: { fontSize: 30, lineHeight: 32, color: colors.text },
  heading: { fontSize: 18, color: colors.text },
  body: { paddingHorizontal: 16, paddingBottom: 16, alignItems: 'stretch' },
  writing: { position: 'absolute' },
  input: { padding: 0, includeFontPadding: false, textAlignVertical: 'top' },
  waiting: { opacity: 0 },
  title: { lineHeight: undefined, textAlignVertical: 'center' },
  hint: { position: 'absolute', top: 0, left: 0, right: 0, color: colors.faint, includeFontPadding: false },
  measure: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0 },
  section: { marginTop: 18, marginBottom: 9, fontSize: 14, color: colors.text },
  papers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  paper: { alignItems: 'center', gap: 5, minWidth: 92, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', backgroundColor: '#F7F6FB' },
  paperOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  paperName: { fontSize: 11, color: colors.text2 },
  paperCount: { marginTop: -3, fontSize: 10, color: colors.muted },
  when: { flexDirection: 'row', padding: 4, borderRadius: 12, backgroundColor: colors.lineSoft },
  option: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 9 },
  optionOn: { backgroundColor: colors.white },
  optionText: { fontSize: 13, color: colors.muted },
  optionTextOn: { fontSize: 13, color: colors.primaryText },
  calendar: { marginTop: 12, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: colors.line },
  month: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 6 },
  arrow: { fontSize: 22, color: colors.muted },
  monthText: { fontSize: 14, color: colors.text },
  days: { flexDirection: 'row', flexWrap: 'wrap' },
  day: { width: `${100 / 7}%`, height: 34, alignItems: 'center', justifyContent: 'center' },
  weekday: { fontSize: 11, color: colors.muted },
  date: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  dateOn: { backgroundColor: colors.primary },
  dateText: { fontSize: 13, color: colors.text },
  dateTextOn: { color: colors.white },
  past: { color: '#CED4DA' },
  footer: { paddingHorizontal: 16, paddingTop: 8 },
  note: { marginBottom: 8, textAlign: 'center', fontSize: 12, color: colors.muted },
  send: { alignItems: 'center', paddingVertical: 14, borderRadius: 14, backgroundColor: colors.primary },
  off: { opacity: 0.5 },
  sendText: { fontSize: 15, color: colors.white },
})
