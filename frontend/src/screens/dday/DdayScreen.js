import { useRef, useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text, TextInput } from '../../components/AppText.js'
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DDAY_TITLE_MAX, updateDday } from '../../api/couple.js'
import LineIcon from '../../components/icons/LineIcon.js'
import { colors } from '../../theme/colors.js'
import { anniversaries, ddayCount, formatDate, fromLocalDate, toLocalDate, todayKST } from '../../utils/dday.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

function failAlert() {
  showDialog('저장하지 못했어요', '잠시 후 다시 시도해 주세요.')
}

function AnniversaryRow({ item, next }) {
  const past = item.daysLeft < 0
  const today = item.daysLeft === 0
  return (
    <View style={[styles.row, next && styles.rowNext]}>
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, past && styles.past, next && styles.rowLabelNext]}>{item.label}</Text>
        <Text style={[styles.rowDate, past && styles.past]}>{formatDate(item.date)}</Text>
      </View>
      <Text style={[styles.rowLeft, past && styles.past, next && styles.rowLeftNext]}>
        {past ? '지남' : today ? 'D-DAY' : `D-${item.daysLeft}`}
      </Text>
    </View>
  )
}

/**
 * 디데이 수정 창. 화면 아래에서 올라오고, 디데이 이름과 사귄 날을 같이 고쳐서 한 번에 저장한다.
 * 사귄 날을 바꾸면 디데이가 달라지니 저장 전에 한 번 확인한다.
 */
function EditSheet({ visible, startedOn, title, defaultTitle, today, onCancel, onSave }) {
  const insets = useSafeAreaInsets()
  const [draftTitle, setDraftTitle] = useState('')
  const [draftDate, setDraftDate] = useState(startedOn)
  const [calendarOpen, setCalendarOpen] = useState(false) // iOS: 달력을 펼쳤는지

  // 창이 열릴 때마다 지금 값으로 채운다
  const onShow = () => {
    setDraftTitle(title || defaultTitle)
    setDraftDate(startedOn)
    setCalendarOpen(false)
  }

  const trimmed = draftTitle.trim()
  // 비우거나 기본 이름과 같으면 기본 이름을 쓴다 (null로 저장)
  const nextTitle = trimmed && trimmed !== defaultTitle ? trimmed : null

  const pickDate = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: toLocalDate(draftDate ?? today),
        maximumDate: toLocalDate(today),
        onChange: (event, value) => event.type === 'set' && value && setDraftDate(fromLocalDate(value)),
      })
    } else {
      setCalendarOpen((open) => !open)
    }
  }

  const save = () => {
    const changes = {}
    if (nextTitle !== (title || null)) changes.ddayTitle = nextTitle
    if (draftDate !== startedOn) changes.startedOn = draftDate
    if (!changes.startedOn) return onSave(changes)
    showDialog('사귄 날을 바꿀까요?', `${formatDate(draftDate)}로 바꾸면 D+${ddayCount(draftDate, today)}이 돼요.`, [
      { text: '취소', style: 'cancel' },
      { text: '바꾸기', onPress: () => onSave(changes) },
    ])
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onShow={onShow} onRequestClose={onCancel}>
      <KeyboardAvoidingView style={styles.sheetWrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="닫기" />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <Text style={styles.sheetTitle}>디데이 수정</Text>

          <Text style={styles.fieldLabel}>디데이 이름</Text>
          <TextInput
            value={draftTitle}
            onChangeText={setDraftTitle}
            maxLength={DDAY_TITLE_MAX}
            returnKeyType="done"
            placeholder={defaultTitle}
            placeholderTextColor={colors.faint}
            style={styles.input}
            accessibilityLabel="디데이 이름"
          />
          <View style={styles.inputHintRow}>
            <Text style={styles.inputHint}>비우면 기본 이름({defaultTitle})으로 돌아가요</Text>
            <Text style={styles.inputHint}>
              {trimmed.length}/{DDAY_TITLE_MAX}
            </Text>
          </View>

          <Text style={[styles.fieldLabel, styles.fieldGap]}>사귄 날</Text>
          <Pressable onPress={pickDate} style={styles.dateField} accessibilityRole="button" accessibilityLabel={`사귄 날 ${draftDate ? formatDate(draftDate) : '없음'}, 고르기`}>
            <Text style={styles.dateText}>{draftDate ? formatDate(draftDate) : '날짜 고르기'}</Text>
            <Text style={styles.dateHint}>{calendarOpen ? '닫기' : draftDate ? `D+${ddayCount(draftDate, today)}` : ''}</Text>
          </Pressable>
          {Platform.OS === 'ios' && calendarOpen && (
            <DateTimePicker
              value={toLocalDate(draftDate ?? today)}
              maximumDate={toLocalDate(today)}
              mode="date"
              display="inline"
              locale="ko-KR"
              themeVariant="light"
              accentColor={colors.primary}
              onChange={(event, value) => value && setDraftDate(fromLocalDate(value))}
            />
          )}

          <View style={styles.sheetButtons}>
            <Pressable onPress={onCancel} style={[styles.sheetButton, styles.cancel]} accessibilityRole="button">
              <Text style={styles.cancelText}>취소</Text>
            </Pressable>
            <Pressable onPress={save} style={[styles.sheetButton, styles.save]} accessibilityRole="button">
              <Text style={styles.saveText}>저장</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
      <DialogHost />
    </Modal>
  )
}

/**
 * 디데이 화면. 위쪽(디데이 · 이름 · 사귄 날)은 고정이고, 아래 기념일 목록만 스크롤된다.
 * 목록은 '오늘'부터 보이고, 지난 기념일은 위로 스크롤해야 보인다.
 * 오른쪽 위 수정 버튼으로 이름과 사귄 날을 같이 고친다.
 * title이 없으면 defaultTitle('민지 ♥ 준호')을 쓴다. 이름을 비워서 저장하면 기본 이름으로 돌아간다.
 * 저장이 끝나면 onChange({ startedOn?, ddayTitle? })로 바뀐 값만 알려준다.
 */
export default function DdayScreen({ visible, onClose, startedOn, title, defaultTitle, onChange }) {
  const insets = useSafeAreaInsets()
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const scrollRef = useRef(null)
  const todayY = useRef(null)
  const contentHeight = useRef(0)
  const [ready, setReady] = useState(false) // '오늘' 위치로 스크롤을 마쳤는지 (그 전엔 목록을 숨겨 깜빡임을 막는다)

  const today = todayKST()
  // 연결한 커플에게 사귄 날이 아직 없을 수 있다
  const dday = startedOn ? ddayCount(startedOn, today) : null
  const { list, nextIndex } = startedOn ? anniversaries(startedOn, today) : { list: [], nextIndex: 0 }
  const shownTitle = title || defaultTitle

  const save = async (changes) => {
    setEditing(false)
    if (!Object.keys(changes).length) return
    setSaving(true)
    try {
      onChange(await updateDday(changes))
    } catch {
      failAlert()
    } finally {
      setSaving(false)
    }
  }

  // '오늘' 줄 위치와 목록 전체 높이가 둘 다 잡힌 뒤에 스크롤한다.
  // 높이가 잡히기 전에 scrollTo를 부르면 0으로 잘려서 맨 위(지난 기념일)부터 보인다.
  const scrollToToday = () => {
    if (ready || todayY.current == null || contentHeight.current <= todayY.current) return
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: todayY.current, animated: false })
      setReady(true)
    })
  }

  const rows = list.map((item, i) => <AnniversaryRow key={item.key} item={item} next={i === nextIndex} />)
  rows.splice(
    nextIndex,
    0,
    <View
      key="today"
      style={styles.today}
      onLayout={(e) => {
        todayY.current = e.nativeEvent.layout.y
        scrollToToday()
      }}
    >
      <View style={styles.todayLine} />
      <Text style={styles.todayText}>오늘 · D+{dday}</Text>
      <View style={styles.todayLine} />
    </View>,
  )

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerButton} accessibilityRole="button" accessibilityLabel="뒤로">
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>디데이</Text>
          <Pressable
            onPress={() => setEditing(true)}
            disabled={saving}
            hitSlop={10}
            style={styles.headerButton}
            accessibilityRole="button"
            accessibilityLabel="디데이 수정"
          >
            {saving ? <ActivityIndicator size="small" color={colors.primary} /> : <LineIcon name="edit" size={22} color={colors.text2} />}
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Text style={styles.title} numberOfLines={2}>
            {shownTitle}
          </Text>
          <View style={styles.heroDday} accessible accessibilityLabel={startedOn ? `사귄 지 ${dday}일째` : '사귄 날이 없어요'}>
            <Text style={styles.bigDday}>{startedOn ? `D+${dday}` : 'D+?'}</Text>
          </View>
          <View style={styles.since}>
            <Text style={styles.sinceText}>{startedOn ? `${formatDate(startedOn)} 부터` : '오른쪽 위에서 사귄 날을 알려 주세요'}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>기념일</Text>
        {/* 사귄 날이 없으면 '오늘' 줄로 옮길 기준이 없어 목록을 그리지 않는다 */}
        {startedOn && <ScrollView
          ref={scrollRef}
          style={[styles.list, !ready && styles.hidden]}
          contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}
          onContentSizeChange={(w, h) => {
            contentHeight.current = h
            scrollToToday()
          }}
        >
          {rows}
        </ScrollView>}
      </View>

      <EditSheet
        visible={editing}
        startedOn={startedOn}
        title={title}
        defaultTitle={defaultTitle}
        today={today}
        onCancel={() => setEditing(false)}
        onSave={save}
      />
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, height: 48 },
  headerButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 30, lineHeight: 32, color: colors.text },
  headerTitle: { fontSize: 16, color: colors.text },

  hero: { alignItems: 'center', paddingTop: 28, paddingBottom: 32, paddingHorizontal: 24, backgroundColor: colors.primarySoft },
  title: { fontSize: 17, color: colors.text, textAlign: 'center' },
  bigDday: { fontSize: 60, lineHeight: 68, color: colors.primaryText },
  heroDday: { marginTop: 18, marginBottom: 16 },
  since: {
    justifyContent: 'center',
    minHeight: 32,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.white,
  },
  sinceText: { fontSize: 13, color: colors.text2 },

  list: { flex: 1 },
  hidden: { opacity: 0 },
  sectionTitle: { marginTop: 20, marginBottom: 4, marginHorizontal: 20, fontSize: 14, color: colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  rowNext: { marginHorizontal: 12, paddingHorizontal: 8, borderRadius: 12, borderBottomWidth: 0, backgroundColor: '#FDE8EE' },
  rowText: { flex: 1, gap: 3 },
  rowLabel: { fontSize: 16, color: colors.text },
  rowLabelNext: { color: '#C2557A' },
  rowDate: { fontSize: 12, color: colors.muted },
  rowLeft: { fontSize: 15, color: colors.primaryText },
  rowLeftNext: { color: '#C2557A' },
  past: { color: colors.faint },
  today: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 20, marginVertical: 10 },
  todayLine: { flex: 1, height: 1, backgroundColor: colors.heart },
  todayText: { fontSize: 12, color: colors.heart },

  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { paddingTop: 20, paddingHorizontal: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.white },
  sheetTitle: { fontSize: 16, color: colors.text, marginBottom: 12 },
  sheetButtons: { flexDirection: 'row', gap: 8, marginTop: 16 },
  sheetButton: { flex: 1, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cancel: { backgroundColor: colors.lineSoft },
  cancelText: { fontSize: 15, color: colors.text2 },
  save: { backgroundColor: colors.primary },
  saveText: { fontSize: 15, color: colors.white },
  input: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 16,
    color: colors.text,
  },
  fieldLabel: { fontSize: 12, color: colors.muted, marginBottom: 6 },
  fieldGap: { marginTop: 18 },
  dateField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateText: { fontSize: 16, color: colors.text },
  dateHint: { fontSize: 13, color: colors.primaryText },
  inputHintRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 6 },
  inputHint: { fontSize: 12, color: colors.faint },
})
