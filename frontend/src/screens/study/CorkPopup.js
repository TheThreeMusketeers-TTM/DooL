import { useEffect, useState } from 'react'
import { Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text, TextInput } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { WEEK_DAYS, addDays, hoursMinutes } from '../../utils/studyTime.js'
import { addTodo, checkTodo, deleteTodo, fetchTodos, saveBet } from '../../api/study.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const HER = '#F2A3B8'
const HIM = '#9CC3EA'
const TEXT_MAX = 50
const BAR_HEIGHT = 72

const failAlert = () => showDialog('저장하지 못했어요', '잠시 뒤에 다시 해 주세요')

// 핀으로 꽂은 종이
function Sheet({ pin, children }) {
  return (
    <View style={styles.sheet}>
      <View style={[styles.pin, { backgroundColor: pin }]} />
      {children}
    </View>
  )
}

function WeekSheet({ board, names }) {
  const todayIndex = WEEK_DAYS.findIndex((_, i) => addDays(board.weekStart, i) === board.today)
  const [picked, setPicked] = useState(null) // 시간을 펼쳐 본 요일
  const max = Math.max(4 * 3600, ...board.me.dailySeconds, ...board.partner.dailySeconds)
  const range = [board.weekStart, addDays(board.weekStart, 6)].map((d) => d.slice(5).replace('-', '.')).join(' ~ ')

  return (
    <Sheet pin="#E8789A">
      <View style={styles.head}>
        <Text style={styles.title}>이번 주 공부</Text>
        <Text style={styles.sub}>{range}</Text>
        {board.me.streakDays > 0 && <Text style={styles.streak}>{board.me.streakDays}일 연속</Text>}
      </View>
      <View style={styles.sum}>
        {[['me', HER], ['partner', HIM]].map(([who, color]) => (
          <View key={who}>
            <View style={styles.legend}>
              <View style={[styles.swatch, { backgroundColor: color }]} />
              <Text style={styles.sub}>{names[who]}</Text>
            </View>
            <Text style={styles.total}>{hoursMinutes(board[who].totalSeconds)}</Text>
          </View>
        ))}
      </View>
      <View style={styles.week}>
        {WEEK_DAYS.map((day, i) => (
          <Pressable
            key={day}
            onPress={() => setPicked(picked === i ? null : i)}
            style={[styles.day, picked === i && styles.dayOn]}
            accessibilityRole="button"
            accessibilityLabel={`${day}요일 ${names.me} ${hoursMinutes(board.me.dailySeconds[i])}, ${names.partner} ${hoursMinutes(board.partner.dailySeconds[i])}`}
          >
            <View style={styles.bars}>
              <View style={[styles.bar, { height: (board.me.dailySeconds[i] / max) * BAR_HEIGHT, backgroundColor: HER }]} />
              <View style={[styles.bar, { height: (board.partner.dailySeconds[i] / max) * BAR_HEIGHT, backgroundColor: HIM }]} />
            </View>
            <Text style={i === todayIndex ? styles.streak : styles.sub}>{day}</Text>
          </Pressable>
        ))}
      </View>
      {picked == null ? (
        <Text style={[styles.sub, styles.picked]}>막대를 누르면 그날 시간이 보여요</Text>
      ) : (
        <View style={styles.pickedRow}>
          <Text style={styles.streak}>
            {addDays(board.weekStart, picked).slice(5).replace('-', '.')} ({WEEK_DAYS[picked]})
          </Text>
          {[['me', HER], ['partner', HIM]].map(([who, color]) => (
            <View key={who} style={styles.legend}>
              <View style={[styles.swatch, { backgroundColor: color }]} />
              <Text style={styles.pickedTime}>{hoursMinutes(board[who].dailySeconds[picked])}</Text>
            </View>
          ))}
        </View>
      )}
    </Sheet>
  )
}

// 글 한 줄을 입력받는 줄. 저장에 실패하면 쓰던 글을 남긴다
function InputRow({ placeholder, initial = '', onSave, onCancel }) {
  const [text, setText] = useState(initial)
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!text.trim() || saving) return
    setSaving(true)
    try {
      await onSave(text.trim())
    } catch {
      failAlert()
      setSaving(false)
    }
  }

  return (
    <View style={styles.inputRow}>
      <TextInput
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        placeholder={placeholder}
        maxLength={TEXT_MAX}
        returnKeyType="done"
        autoFocus
        style={styles.input}
      />
      <Pressable onPress={submit} disabled={saving} hitSlop={8} accessibilityRole="button">
        <Text style={styles.streak}>저장</Text>
      </Pressable>
      <Pressable onPress={onCancel} hitSlop={8} accessibilityRole="button">
        <Text style={styles.sub}>취소</Text>
      </Pressable>
    </View>
  )
}

function TodoSheet({ partnerName }) {
  const [todos, setTodos] = useState(null) // { me, partner }
  const [who, setWho] = useState('me')
  const [adding, setAdding] = useState(false)

  const load = () => fetchTodos().then(setTodos).catch(() => setTodos({ failed: true, me: [], partner: [] }))
  useEffect(() => {
    load()
  }, [])

  const setMine = (change) => setTodos((cur) => ({ ...cur, me: change(cur.me) }))
  const list = todos?.[who] ?? []
  const mine = who === 'me'

  // 먼저 바꿔 보여주고, 실패하면 되돌린다
  const toggle = (todo) => {
    const mark = (done) => setMine((items) => items.map((t) => (t.id === todo.id ? { ...t, done } : t)))
    mark(!todo.done)
    checkTodo(todo.id, !todo.done).catch(() => {
      mark(todo.done)
      failAlert()
    })
  }
  const remove = (todo) =>
    showDialog('할 일을 지울까요?', todo.content, [
      { text: '취소', style: 'cancel' },
      {
        text: '지우기',
        style: 'destructive',
        onPress: () => deleteTodo(todo.id).then(() => setMine((items) => items.filter((t) => t.id !== todo.id))).catch(failAlert),
      },
    ])
  const add = async (content) => {
    const todo = await addTodo(content)
    setMine((items) => [...items, todo])
    setAdding(false)
  }

  return (
    <Sheet pin="#7B72C4">
      <View style={styles.head}>
        <Text style={styles.title}>오늘 할 일</Text>
        <Text style={styles.sub}>
          {list.filter((t) => t.done).length}/{list.length}
        </Text>
        <View style={styles.seg}>
          {[['me', '나'], ['partner', partnerName]].map(([key, label]) => (
            <Pressable key={key} onPress={() => setWho(key)} style={[styles.segItem, who === key && styles.segOn]} accessibilityRole="button" accessibilityState={{ selected: who === key }}>
              <Text style={who === key ? styles.segOnText : styles.sub} numberOfLines={1}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {todos?.failed ? (
        <Pressable onPress={load} style={styles.todo} accessibilityRole="button">
          <Text style={styles.sub}>불러오지 못했어요. 눌러서 다시 불러오기</Text>
        </Pressable>
      ) : (
        <>
          {todos && list.length === 0 && <Text style={[styles.sub, styles.empty]}>아직 할 일이 없어요</Text>}
          {list.map((todo) => (
            <View key={todo.id} style={styles.todo}>
              <Pressable
                onPress={() => toggle(todo)}
                disabled={!mine}
                style={styles.todoMain}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: todo.done, disabled: !mine }}
              >
                <View style={[styles.box, todo.done && styles.boxOn]}>{todo.done && <Text style={styles.check}>✓</Text>}</View>
                <Text style={[styles.todoText, todo.done && styles.doneText]}>{todo.content}</Text>
              </Pressable>
              {mine && (
                <Pressable onPress={() => remove(todo)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${todo.content} 지우기`}>
                  <Text style={styles.sub}>✕</Text>
                </Pressable>
              )}
            </View>
          ))}
          {mine && todos && (adding ? (
            <InputRow placeholder="할 일" onSave={add} onCancel={() => setAdding(false)} />
          ) : (
            <Pressable onPress={() => setAdding(true)} style={styles.todo} accessibilityRole="button">
              <Text style={styles.streak}>+ 할 일 추가</Text>
            </Pressable>
          ))}
        </>
      )}
    </Sheet>
  )
}

function BetSheet({ board, names, onChanged }) {
  const [editing, setEditing] = useState(false)

  const save = async (content) => {
    await saveBet(content)
    await onChanged()
    setEditing(false)
  }

  return (
    <Sheet pin="#F0B43C">
      <Text style={styles.title}>이번 주 내기</Text>
      {editing ? (
        <InputRow placeholder="예: 마라탕 사기" initial={board.bet ?? ''} onSave={save} onCancel={() => setEditing(false)} />
      ) : (
        <View style={styles.betRow}>
          <View style={styles.betBody}>
            <Text style={styles.betText}>{board.bet ?? '아직 없어요'}</Text>
            <Text style={styles.sub}>일요일까지 적게 공부한 사람이 져요</Text>
          </View>
          <Pressable onPress={() => setEditing(true)} style={styles.soft} accessibilityRole="button">
            <Text style={styles.streak}>{board.bet ? '바꾸기' : '정하기'}</Text>
          </Pressable>
        </View>
      )}
      {board.lastBet && (
        <View style={styles.last}>
          <Text style={styles.sub}>지난주 · {board.lastBet.content}</Text>
          <Text style={styles.streak}>{board.lastBet.loser ? `진 사람 · ${names[board.lastBet.loser]}` : '비겼어요'}</Text>
        </View>
      )}
    </Sheet>
  )
}

/** 코르크보드를 눌렀을 때의 팝업. 내기를 바꾸면 onChanged로 보드 요약을 다시 읽는다 */
export default function CorkPopup({ visible, board, names, onChanged, onClose }) {
  const insets = useSafeAreaInsets()
  const [typing, setTyping] = useState(false) // 키보드가 떠 있는지

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true))
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.dim} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="닫기" />
        {/* 안드로이드는 키보드가 뜨면 insets.bottom이 키보드 높이만큼 커져서, 그때는 쓰지 않는다 */}
        <View style={[styles.frame, { marginTop: insets.top + 24, marginBottom: (typing ? 0 : insets.bottom) + 24 }]}>
          <ScrollView contentContainerStyle={styles.cork} keyboardShouldPersistTaps="handled">
            {board ? (
              <>
                <WeekSheet board={board} names={names} />
                <TodoSheet partnerName={names.partner} />
                <BetSheet board={board} names={names} onChanged={onChanged} />
              </>
            ) : (
              <Sheet pin="#7B72C4">
                <Pressable onPress={onChanged} accessibilityRole="button">
                  <Text style={styles.sub}>불러오지 못했어요. 눌러서 다시 불러오기</Text>
                </Pressable>
              </Sheet>
            )}
          </ScrollView>
          <Pressable onPress={onClose} hitSlop={10} style={styles.close} accessibilityRole="button" accessibilityLabel="닫기">
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  dim: { flex: 1, justifyContent: 'center', paddingHorizontal: 14, backgroundColor: 'rgba(30, 26, 40, 0.45)' },
  frame: { flexShrink: 1, borderWidth: 8, borderColor: '#C99A6B', borderRadius: 6, backgroundColor: '#DCB68A' },
  cork: { padding: 16, gap: 18 },
  close: { position: 'absolute', right: -12, top: -14, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, borderWidth: 2, borderColor: '#7D5C3E' },
  closeText: { fontSize: 13, color: colors.text },
  sheet: { backgroundColor: '#FFFDF8', paddingTop: 16, paddingHorizontal: 14, paddingBottom: 14, gap: 8 },
  pin: { position: 'absolute', top: -5, alignSelf: 'center', width: 9, height: 9 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  title: { fontSize: 15, color: colors.text },
  sub: { fontSize: 12, color: colors.muted },
  streak: { fontSize: 12, color: colors.primaryText },
  sum: { flexDirection: 'row', gap: 28 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  swatch: { width: 8, height: 8 },
  total: { fontSize: 18, color: colors.text },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 4, paddingHorizontal: 2, paddingTop: 4, borderRadius: 8 },
  dayOn: { backgroundColor: colors.primarySoft },
  picked: { textAlign: 'center', paddingVertical: 2 },
  pickedRow: { flexDirection: 'row', justifyContent: 'center', gap: 14, paddingVertical: 2 },
  pickedTime: { fontSize: 12, color: colors.text },
  bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2, width: 30, height: BAR_HEIGHT, borderBottomWidth: 2, borderBottomColor: '#D9D2E6' },
  bar: { width: 10 },
  seg: { flexDirection: 'row', marginLeft: 'auto', padding: 2, borderRadius: 8, backgroundColor: '#F0EDF6' },
  segItem: { paddingHorizontal: 11, paddingVertical: 4, borderRadius: 6, maxWidth: 90 },
  segOn: { backgroundColor: colors.white },
  segOnText: { fontSize: 12, color: colors.primaryText },
  empty: { paddingVertical: 4 },
  todo: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  todoMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  box: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: colors.primaryLine, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  check: { fontSize: 11, lineHeight: 14, color: colors.white },
  todoText: { flex: 1, fontSize: 13, color: colors.text },
  doneText: { color: colors.faint, textDecorationLine: 'line-through' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, paddingVertical: 6, paddingHorizontal: 8, borderWidth: 1, borderColor: colors.primaryLine, borderRadius: 8, fontSize: 13, color: colors.text },
  betRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  betBody: { flex: 1, gap: 3 },
  last: { gap: 3, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#EEE8DA' },
  betText: { fontSize: 15, color: colors.text },
  soft: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 11, backgroundColor: colors.primarySoft },
})
