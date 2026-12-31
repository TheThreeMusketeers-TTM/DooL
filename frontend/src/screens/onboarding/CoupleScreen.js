import * as Clipboard from 'expo-clipboard'
import { useEffect, useRef, useState } from 'react'
import { Keyboard, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { CODE_LENGTH } from '../../utils/inviteCode.js'
import { useHardwareBack } from '../../utils/useHardwareBack.js'
import AuthButton from '../auth/AuthButton.js'
import AuthLayout from '../auth/AuthLayout.js'
import CancelSignup, { useCancelSignup } from './CancelSignup.js'
import CodeInput from './CodeInput.js'
import InviteCode, { shareCode } from './InviteCode.js'
import MiddleGroup from './MiddleGroup.js'

// 커플 연결. 크기와 간격은 디자인 "완전 최종 · 커플 연결"(390×844) 값이고,
// 배치는 사귄 날짜처럼 제목은 위에, 내용은 제목과 버튼 사이 가운데에 둔다.

const COPIED_MS = 1500
const RESIZE_MS = 100 // 키보드만큼 화면이 줄어든 다음에 스크롤한다

/**
 * @param {{ code: string, until: number }|null} props.invite 내 코드
 * @param {string|null} props.problem 서버에 연결하지 못했을 때 안내
 * @param {(code: string) => Promise<string|null>} props.connect 실패하면 안내 문구를 돌려준다
 * @param {boolean} props.returning 짝꿍이 탈퇴해서 돌아온 사람인지 (캐릭터가 이미 있다)
 * @param {() => void} props.onBack 사귄 날짜로
 * @param {() => void} props.onWait 연결 대기 화면으로
 * @param {() => void} props.onCanceled 가입을 취소해서 계정을 지웠을 때
 * @param {() => void} props.onConnected 가입을 취소하려는데 이미 짝꿍과 연결돼 있을 때
 */
export default function CoupleScreen({ invite, problem, connect, returning, onBack, onWait, onCanceled, onConnected }) {
  const [code, setCode] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(null) // 복사 버튼에 잠깐 보여 줄 결과
  const scroll = useRef(null)
  const full = code.length === CODE_LENGTH

  const { canceling, askCancel } = useCancelSignup(returning, onCanceled, onConnected)
  const busy = connecting || canceling

  // 연결하거나 가입을 취소하는 중에는 나가지 않는다 (끝나면서 화면이 엉뚱하게 넘어간다)
  const back = () => !busy && onBack()
  useHardwareBack(back)

  // 작은 폰에서도 키보드 위로 입력칸이 보이게 한다
  useEffect(() => {
    let timer = null
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      clearTimeout(timer)
      timer = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), RESIZE_MS)
    })
    return () => {
      clearTimeout(timer)
      sub.remove()
    }
  }, [])

  useEffect(() => {
    if (!copied) return undefined
    const timer = setTimeout(() => setCopied(null), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    const ok = await Clipboard.setStringAsync(invite.code).catch(() => false)
    setCopied(ok ? '복사했어요' : '복사하지 못했어요')
  }

  const change = (next) => {
    setCode(next)
    setError(null)
    // 다 넣으면 키보드를 내려서 연결하기 버튼을 보여 준다
    if (next.length === CODE_LENGTH && !full) Keyboard.dismiss()
  }

  const submit = async () => {
    if (!full || busy) return
    setConnecting(true)
    setError(null)
    const failed = await connect(code)
    // 연결되면 화면이 넘어가므로 버튼을 다시 켜지 않는다
    if (!failed) return
    setError(failed)
    setConnecting(false)
  }

  const footer = (
    <View style={styles.footer}>
      <AuthButton label="연결하기" onPress={submit} disabled={!full || canceling} loading={connecting} />
      <Pressable onPress={onWait} disabled={busy} style={styles.wait} accessibilityRole="button" accessibilityLabel="코드만 보내고 기다릴게요">
        <Text style={styles.small}>코드만 보내고 기다릴게요 →</Text>
      </Pressable>
    </View>
  )

  return (
    <AuthLayout
      title="짝꿍이랑 연결해요"
      oneLineTitle
      captions={{ above: '짝꿍과 코드를 주고받아요', below: '내 코드를 보내거나, 짝꿍 코드를 넣어요' }}
      onBack={back}
      headerRight={<CancelSignup returning={returning} onPress={askCancel} disabled={busy} />}
      footer={footer}
      scrollRef={scroll}
    >
      <MiddleGroup notice={error}>
        <InviteCode invite={invite} />
        <View style={styles.actions}>
          <Pressable onPress={copy} disabled={!invite} style={styles.action} accessibilityRole="button" accessibilityLiveRegion="polite">
            <Text style={[styles.actionText, !invite && styles.off]}>{copied ?? '복사'}</Text>
          </Pressable>
          <Pressable onPress={() => shareCode(invite.code)} disabled={!invite} style={styles.action} accessibilityRole="button" accessibilityLabel="코드 보내기">
            <Text style={[styles.actionText, !invite && styles.off]}>코드 보내기 ↗</Text>
          </Pressable>
        </View>
        {problem && (
          <Text style={styles.error} accessibilityRole="alert">
            {problem}
          </Text>
        )}

        <View style={styles.divider} />

        <Text style={styles.small}>짝꿍 코드</Text>
        <CodeInput style={styles.input} value={code} onChange={change} editable={!busy} onSubmit={submit} />
      </MiddleGroup>
    </AuthLayout>
  )
}

const styles = StyleSheet.create({
  actions: { marginTop: 10, flexDirection: 'row', justifyContent: 'center', gap: 18 },
  action: { height: 40, paddingHorizontal: 6, justifyContent: 'center' },
  actionText: { fontSize: 11, letterSpacing: 0.6, color: colors.text },
  off: { color: colors.faint },
  divider: { height: 1, marginVertical: 22, backgroundColor: colors.line },
  small: { fontSize: 11, letterSpacing: 0.6, color: colors.muted },
  input: { marginTop: 10 },
  error: { marginTop: 10, fontSize: 13, color: colors.danger, textAlign: 'center' },
  footer: { paddingBottom: 8 },
  wait: { height: 44, marginTop: 4, alignItems: 'center', justifyContent: 'center' },
})
