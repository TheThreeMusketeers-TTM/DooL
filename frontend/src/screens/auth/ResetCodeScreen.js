import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthButton from './AuthButton.js'
import AuthField from './AuthField.js'
import ResetLayout from './ResetLayout.js'
import { authErrorMessage } from './authMessages.js'
import useKeepButtonVisible from './useKeepButtonVisible.js'

const CODE_LENGTH = 6
const VALID_SECONDS = 600 // 서버의 코드 유효 시간
export const RESEND_SECONDS = 60 // 서버도 60초 안에는 다시 보내지 않는다
// 이 코드로는 더 해 볼 수 없는 실패. 입력칸을 비운다
const USELESS_CODE = ['INVALID_RESET_CODE', 'RESET_CODE_EXPIRED', 'RESET_CODE_LOCKED']

/** sentAt부터 지난 초. 앱을 나갔다 와도 맞게 지금 시각으로 다시 계산한다 */
function useSecondsSince(sentAt) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [sentAt])
  return Math.max(0, Math.floor((now - sentAt) / 1000))
}

/** 입력칸 안의 작은 알약 버튼. 60초 전에는 회색(on=false), 지나면 보라. 회색일 때 눌러도 onPress는 온다. strong이면 보라 테두리로 눈에 띄게 */
function ResendPill({ on, sending, disabled, strong, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [styles.pill, on && styles.pillOn, on && strong && styles.pillStrong, on && pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="코드 재전송"
      accessibilityState={{ disabled: !on || disabled, busy: sending }}
    >
      {sending ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <Text style={[styles.pillText, on && styles.pillTextOn]} maxFontSizeMultiplier={1.2}>
          재전송
        </Text>
      )}
    </Pressable>
  )
}

/**
 * 비밀번호 찾기 2단계: 메일로 받은 숫자 6자리. 다 치면 바로 확인한다.
 * @param {string} props.email 코드를 보낸 이메일
 * @param {number} props.sentAt 코드를 보낸 시각 (ms)
 * @param {'RESET_CODE_LOCKED'|'RESET_CODE_EXPIRED'|null} props.dead 이 코드를 더 쓸 수 없는 까닭. 새 코드를 받아야 한다
 * @param {() => void} props.onBack 이메일 입력 화면으로. 뒤로와 이메일 칸의 "변경"이 같이 쓴다
 * @param {(code: string) => Promise<void>} props.onVerify 코드 확인. 실패하면 던진다
 * @param {() => Promise<void>} props.onResend 새 코드 보내기. 실패하면 던진다
 */
export default function ResetCodeScreen({ email, sentAt, dead, onBack, onVerify, onResend }) {
  const [code, setCode] = useState('')
  const [message, setMessage] = useState(null) // { text, failed }
  const [working, setWorking] = useState(null) // 'VERIFY' | 'RESEND'
  const [tooSoon, setTooSoon] = useState(false) // 60초 전에 재전송을 눌렀다
  const busy = useRef(false) // 자동 확인과 버튼이 겹쳐 두 번 보내지 않게 한다
  const since = useSecondsSince(sentAt)
  const secondsLeft = dead === 'RESET_CODE_EXPIRED' ? 0 : Math.max(0, VALID_SECONDS - since)
  const canResend = since >= RESEND_SECONDS
  const deadCode = dead ?? (secondsLeft === 0 ? 'RESET_CODE_EXPIRED' : null)
  const { scrollRef, lastField } = useKeepButtonVisible()

  const run = async (kind, action) => {
    if (busy.current) return
    busy.current = true
    setWorking(kind)
    setMessage(null)
    try {
      await action()
    } catch (e) {
      if (USELESS_CODE.includes(e.code)) setCode('')
      setMessage({ text: authErrorMessage(e), failed: true })
    }
    busy.current = false
    setWorking(null)
  }

  const verify = (value) => run('VERIFY', () => onVerify(value))

  const resend = () => {
    if (!canResend) {
      setTooSoon(true)
      return
    }
    run('RESEND', async () => {
      await onResend()
      setCode('')
      setTooSoon(false)
      setMessage({ text: '새 코드를 보냈어요', failed: false })
    })
  }

  const change = (text) => {
    if (busy.current) return
    const next = text.replace(/[^0-9]/g, '').slice(0, CODE_LENGTH)
    setCode(next)
    if (next === code) return
    setMessage(null)
    if (next.length === CODE_LENGTH && !deadCode) verify(next)
  }

  const footer = (
    <View style={styles.footer}>
      <AuthButton label="확인" onPress={() => verify(code)} disabled={Boolean(deadCode) || code.length < CODE_LENGTH} loading={working === 'VERIFY'} />
    </View>
  )
  const shown = message ?? (deadCode ? { text: authErrorMessage({ code: deadCode }), failed: true } : null)

  return (
    <ResetLayout
      icon="mail"
      title="인증 코드 입력"
      guide={'가입된 이메일이면 코드가 도착해요.\n10분 안에 입력해 주세요.'}
      onBack={onBack}
      footer={footer}
      scrollRef={scrollRef}
    >
      <AuthField
        label="EMAIL"
        value={email}
        editable={false}
        accessibilityLabel="코드를 보낸 이메일"
        right={
          <Pressable onPress={onBack} hitSlop={14} style={styles.change} accessibilityRole="button" accessibilityLabel="이메일 변경">
            <Text style={styles.changeText} maxFontSizeMultiplier={1.2}>
              변경
            </Text>
          </Pressable>
        }
      />
      <AuthField
        {...lastField}
        style={styles.next}
        label="CODE"
        placeholder="숫자 6자리"
        value={code}
        onChangeText={change}
        autoFocus
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        right={
          <View style={styles.right}>
            <Text
              style={styles.time}
              maxFontSizeMultiplier={1.2}
              accessibilityLabel={`코드 남은 시간 ${Math.floor(secondsLeft / 60)}분 ${secondsLeft % 60}초`}
            >
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </Text>
            <ResendPill
              on={canResend}
              sending={working === 'RESEND'}
              disabled={Boolean(working)}
              strong={Boolean(deadCode)}
              onPress={resend}
            />
          </View>
        }
      />
      {shown && (
        <Text style={[styles.message, shown.failed && styles.failed]} accessibilityRole="alert">
          {shown.text}
        </Text>
      )}
      {tooSoon && !canResend && (
        <Text style={styles.tooSoon} accessibilityRole="alert">
          1분 뒤에 다시 받을 수 있어요
        </Text>
      )}
    </ResetLayout>
  )
}

const styles = StyleSheet.create({
  next: { marginTop: 18 },
  change: { marginLeft: 12 },
  changeText: { fontSize: 12, color: colors.muted },
  message: { marginTop: 10, fontSize: 13, color: colors.primaryText },
  failed: { color: colors.danger },
  tooSoon: { marginTop: 8, fontSize: 12, color: colors.muted },
  right: { flexDirection: 'row', alignItems: 'center', gap: 10, marginLeft: 12 },
  time: { fontSize: 12, color: colors.muted },
  // 테두리는 늘 두고 색만 바꿔서 강조할 때 크기가 흔들리지 않게 한다
  pill: { minWidth: 58, height: 30, paddingHorizontal: 11, borderRadius: 15, borderWidth: 1, borderColor: colors.lineSoft, backgroundColor: colors.lineSoft, alignItems: 'center', justifyContent: 'center' },
  pillOn: { borderColor: colors.primarySoft, backgroundColor: colors.primarySoft },
  pillStrong: { borderColor: colors.primary },
  pillText: { fontSize: 12, color: colors.muted },
  pillTextOn: { color: colors.primary },
  pressed: { opacity: 0.7 },
  footer: { paddingBottom: 18 },
})
