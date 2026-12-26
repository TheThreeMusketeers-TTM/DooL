import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ANSWER_MAX, editAnswer, fetchQuestion, writeAnswer } from '../../api/qna.js'
import { Text, TextInput } from '../../components/AppText.js'
import ConfirmDialogModal from '../../components/ConfirmDialogModal.js'
import { colors } from '../../theme/colors.js'
import { authErrorMessage } from '../auth/authMessages.js'
import CouplePet from './CouplePet.js'
import { answerDraftKey, loadDraft, saveDraft } from './drafts.js'
import { QuestionHeader, QuestionTitle } from './QuestionHeader.js'
import { CATEGORY_LABELS, FIRST_LINES } from './questionText.js'
import { useKeyboardOpen } from './useKeyboardOpen.js'

const HINT_PET_BOX = 30
const HINT_PET_SIZE = 26

/**
 * 문답 쓰기. 이미 답했으면(detail.me.answer) 그 답을 고친다.
 * 쓰는 중에 나가면 글을 남겨 두고 다시 열 때 이어 쓴다. 고치는 중에 나가면 버릴지 물어본다.
 * @param {object} props.detail fetchQuestion 결과
 * @param {object|null} props.pet "첫 문장 추천받기"에 보일 우리 펫. 못 받았으면 null
 * @param {(detail: object) => void} props.onSaved 저장한 뒤의 fetchQuestion 결과
 * @param {React.RefObject} props.backRef 안드로이드 뒤로 버튼이 부를 함수를 넣어 둔다
 */
export default function WriteAnswer({ detail, pet, onSaved, onBack, backRef }) {
  const insets = useSafeAreaInsets()
  const keyboardOpen = useKeyboardOpen()
  const input = useRef(null)
  const draftKey = answerDraftKey(detail)
  const [answer, setAnswer] = useState(detail.me.answer) // 고칠 답. 없으면 새로 쓴다
  const [text, setText] = useState(() => detail.me.answer?.content ?? loadDraft(draftKey))
  const [hint, setHint] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const [asking, setAsking] = useState(false)

  const content = text.trim()
  const changed = content !== (answer?.content ?? '')
  const ready = content !== '' && changed && !sending

  const change = (next) => {
    setText(next)
    setError(null)
    if (!answer) saveDraft(draftKey, next)
  }

  const back = () => {
    if (sending) return
    if (asking) setAsking(false)
    else if (answer && changed) {
      Keyboard.dismiss()
      setAsking(true)
    } else onBack()
  }
  useEffect(() => {
    backRef.current = back
    return () => {
      backRef.current = null
    }
  })

  const done = (next) => {
    saveDraft(draftKey, '')
    onSaved(next)
  }

  const send = async () => {
    if (!ready) return
    setSending(true)
    setError(null)
    try {
      done(answer ? await editAnswer(detail.coupleQuestionId, answer.id, content) : await writeAnswer(detail.coupleQuestionId, content))
      return
    } catch (e) {
      // 앞서 보낸 답이 저장됐는데 응답만 못 받았거나, 다른 기기에서 먼저 답했다
      const saved = e.code === 'ALREADY_ANSWERED' ? await fetchQuestion(detail.coupleQuestionId).catch(() => null) : null
      if (saved?.me.answer) {
        if (saved.me.answer.content === content) return done(saved)
        setAnswer(saved.me.answer)
        setError('이미 보낸 답이 있어요. 이 글로 바꾸려면 한 번 더 눌러 주세요')
      } else {
        setError(`보내지 못했어요. 쓴 글은 그대로 있어요\n${authErrorMessage(e)}`)
      }
    }
    setSending(false)
  }

  const pickLine = (line) => {
    change(`${line} `)
    setHint(false)
    input.current?.focus()
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <QuestionHeader no={detail.no} right={`${text.length}/${ANSWER_MAX}`} rightLabel={`${ANSWER_MAX}자 중 ${text.length}자`} onBack={back} />
      <View style={styles.main}>
        <QuestionTitle caption={CATEGORY_LABELS[detail.category]} content={detail.content} />
        <View style={styles.line} />
        <TextInput
          ref={input}
          value={text}
          onChangeText={change}
          editable={!sending}
          multiline
          maxLength={ANSWER_MAX}
          placeholder="떠오르는 장면을 편하게 적어 봐"
          placeholderTextColor={colors.faint}
          cursorColor={colors.primary}
          selectionColor={colors.primary}
          accessibilityLabel="내 답"
          style={styles.input}
        />
      </View>

      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      {hint && text === '' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" style={styles.lines} contentContainerStyle={styles.linesInner}>
          {(FIRST_LINES[detail.category] ?? FIRST_LINES.DAILY).map((line) => (
            <Pressable key={line} onPress={() => pickLine(line)} accessibilityRole="button" style={({ pressed }) => [styles.firstLine, pressed && styles.pressed]}>
              <Text style={styles.firstLineText}>{line}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <View style={[styles.footer, { paddingBottom: keyboardOpen ? 10 : Math.max(insets.bottom, 18) }]}>
        {/* 고르면 입력칸을 채우므로, 쓴 글을 덮어쓰지 않게 비어 있을 때만 보인다 */}
        {text === '' && (
          <Pressable
            onPress={() => setHint(!hint)}
            accessibilityRole="button"
            accessibilityState={{ expanded: hint }}
            style={({ pressed }) => [styles.hint, pressed && styles.pressed]}
          >
            <CouplePet pet={pet} box={HINT_PET_BOX} size={HINT_PET_SIZE} />
            <Text style={styles.hintText} maxFontSizeMultiplier={1.2}>
              첫 문장 추천받기
            </Text>
          </Pressable>
        )}
        <Pressable
          onPress={send}
          disabled={!ready}
          accessibilityRole="button"
          accessibilityLabel={answer ? '고치기' : '보내기'}
          accessibilityState={{ disabled: !ready, busy: sending }}
          style={({ pressed }) => [styles.send, !ready && !sending && styles.sendOff, pressed && styles.pressed]}
        >
          {sending ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.sendText} maxFontSizeMultiplier={1.2}>
              {answer ? '고치기' : '보내기'}
            </Text>
          )}
        </Pressable>
      </View>

      <ConfirmDialogModal
        visible={asking}
        title="고치던 글을 버릴까요?"
        message="원래 답은 그대로 남아 있어요"
        confirmLabel="버리기"
        cancelLabel="계속 쓰기"
        destructive
        onCancel={() => setAsking(false)}
        onConfirm={onBack}
      />
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  main: { flex: 1, paddingTop: 8, paddingHorizontal: 24 },
  line: { marginTop: 22, height: 1, backgroundColor: colors.line },
  input: { flex: 1, marginTop: 16, padding: 0, fontSize: 17, lineHeight: 30, color: colors.text, textAlignVertical: 'top' },
  error: { paddingHorizontal: 24, paddingVertical: 8, fontSize: 12, lineHeight: 18, color: colors.danger },
  lines: { flexGrow: 0, marginBottom: 10 },
  linesInner: { gap: 6, paddingHorizontal: 24 },
  firstLine: { minHeight: 34, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 17, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  firstLineText: { fontSize: 13, color: colors.text },
  footer: { marginHorizontal: 24, paddingTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: colors.line },
  hint: { flexShrink: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12, paddingRight: 14, borderRadius: 22, backgroundColor: colors.primarySoft },
  hintText: { flexShrink: 1, fontSize: 13, color: colors.primaryText },
  send: { marginLeft: 'auto', width: 132, minHeight: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text },
  sendOff: { backgroundColor: colors.border },
  sendText: { fontSize: 15, color: colors.white },
  pressed: { opacity: 0.8 },
})
