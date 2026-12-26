import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { REPLY_MAX, fetchTalk, writeTalk } from '../../api/qna.js'
import { Text, TextInput } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { authErrorMessage } from '../auth/authMessages.js'
import { loadDraft, saveDraft, talkDraftKey } from './drafts.js'
import SendIcon from './SendIcon.js'

/**
 * 채팅창의 댓글 쓰는 줄. 쓰던 글은 화면을 닫았다 열어도 남는다.
 * @param {object[]|null} props.talk 이 답의 대화. 못 받았으면 null
 * @param {(answerId: number, talk: object[]) => void} props.onReceive 새로 받은 대화
 * @param {(answerId: number, message: object) => void} props.onSent 서버에 저장된 내 말
 * @param {() => void} props.onDone 다 보낸 뒤
 * @param {React.Ref} props.inputRef 채팅창이 열리면 바로 쓸 수 있게
 */
export default function MessageInput({ answerId, me, talk, onReceive, onSent, onDone, inputRef }) {
  const draftKey = talkDraftKey(answerId, me.userId)
  const [text, setText] = useState(() => loadDraft(draftKey))
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const content = text.trim()
  const ready = content !== '' && !sending

  const change = (next) => {
    if (sending) return
    setText(next)
    setError(null)
    saveDraft(draftKey, next)
  }

  const send = async () => {
    if (!ready) return
    setSending(true)
    setError(null)
    // 보내는 동안 채팅창을 닫았다 열어도 같은 글이 또 나오지 않게 비워 두고, 실패하면 되돌린다
    saveDraft(draftKey, '')
    let sent = false
    try {
      onSent(answerId, await writeTalk(answerId, content))
      sent = true
    } catch (e) {
      // 저장됐는데 응답만 못 받았을 수 있다. 대화에 새로 생겼으면 보낸 것으로 친다 (두 번 보내지 않게)
      const latest = await fetchTalk(answerId).catch(() => null)
      if (latest) {
        const known = talk && new Set(talk.map((it) => it.id))
        sent = Boolean(known) && latest.some((it) => it.userId === me.userId && it.content === content && !known.has(it.id))
        onReceive(answerId, latest)
      }
      if (!sent) {
        if (!loadDraft(draftKey)) saveDraft(draftKey, text)
        setError(`보내지 못했어요. ${authErrorMessage(e)}`)
      }
    }
    if (sent) {
      setText('')
      onDone()
    }
    setSending(false)
  }

  return (
    <View>
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <View style={styles.form}>
        <TextInput
          ref={inputRef}
          value={text}
          onChangeText={change}
          onSubmitEditing={send}
          submitBehavior="submit"
          multiline
          maxLength={REPLY_MAX}
          returnKeyType="send"
          placeholder="댓글 달기"
          placeholderTextColor={colors.faint}
          cursorColor={colors.primary}
          selectionColor={colors.primary}
          accessibilityLabel="댓글"
          style={styles.input}
        />
        <Pressable
          onPress={send}
          disabled={!ready}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="댓글 보내기"
          accessibilityState={{ disabled: !ready, busy: sending }}
          style={({ pressed }) => [styles.send, pressed && styles.pressed]}
        >
          {sending ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <SendIcon color={ready ? colors.primary : colors.faint} />
          )}
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  error: { paddingVertical: 4, fontSize: 12, lineHeight: 18, color: colors.danger },
  form: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  input: { flex: 1, maxHeight: 84, paddingVertical: 9, paddingHorizontal: 0, fontSize: 13, lineHeight: 18, color: colors.text },
  send: { width: 28, height: 36, alignItems: 'flex-end', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
})
