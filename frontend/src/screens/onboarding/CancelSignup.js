import { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet } from 'react-native'
import { isCoupleConnected } from '../../api/couple.js'
import { withdrawAccount } from '../../api/mypage.js'
import { Text } from '../../components/AppText.js'
import { showDialog } from '../../components/dialog.js'
import { colors } from '../../theme/colors.js'
import { authErrorMessage } from '../auth/authMessages.js'
import { WITHDRAW_CONFIRM_PHRASE } from '../mypage/mypageMock.js'

// 연결 전 화면(연결 끊김·사귄 날짜·커플 연결·연결 대기)에서 계정 지우기. 마이페이지의 탈퇴 API로 바로 지우고, 되돌릴 수 없다.
// 새로 가입한 사람에게는 "가입 취소", 짝꿍이 탈퇴해서 돌아온 사람에게는 "탈퇴하기"로 보여 준다.

// 확인 창 문구. 버튼에 destructive를 주지 않아서 빨강 대신 보라로 나온다
const CANCEL = { title: '가입을 취소할까요?', message: '계정이 바로 삭제돼요', keep: '계속 가입하기', leave: '가입 취소', failed: '가입을 취소하지 못했어요' }
const WITHDRAW = { title: '탈퇴할까요?', message: '내 계정과 캐릭터가 모두 삭제되고 되돌릴 수 없어요', keep: '취소', leave: '탈퇴하기', failed: '탈퇴하지 못했어요' }

/** 계정을 지운다. 그 사이 짝꿍과 연결됐으면 커플까지 지워지므로 지우지 않고 false를 돌려준다 */
async function removeAccount() {
  if (await isCoupleConnected(false)) return false
  try {
    await withdrawAccount(WITHDRAW_CONFIRM_PHRASE)
  } catch (e) {
    // 지웠는데 응답만 못 받아서 다시 누른 경우
    if (e.code !== 'USER_NOT_FOUND') throw e
  }
  return true
}

/**
 * @param {boolean} returning 짝꿍이 탈퇴해서 돌아온 사람인지
 * @param {() => void} onCanceled 계정을 지웠을 때
 * @param {() => void} onConnected 지우려고 보니 이미 짝꿍과 연결돼 있을 때
 * @returns {{ canceling: boolean, askCancel: () => void }} canceling이면 지우는 중이라 다른 버튼을 막아야 한다
 */
export function useCancelSignup(returning, onCanceled, onConnected) {
  const [canceling, setCanceling] = useState(false)
  const mounted = useRef(false)
  const latest = useRef(null)
  latest.current = { onCanceled, onConnected }

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const cancel = useCallback(async (failed) => {
    // 확인 창이 떠 있는 동안 짝꿍이 연결해서 화면이 넘어갔으면 지우지 않는다
    if (!mounted.current) return
    setCanceling(true)
    try {
      if (await removeAccount()) latest.current.onCanceled()
      else latest.current.onConnected()
    } catch (e) {
      if (!mounted.current) return
      setCanceling(false)
      showDialog(failed, authErrorMessage(e))
    }
  }, [])

  const askCancel = () => {
    const { title, message, keep, leave, failed } = returning ? WITHDRAW : CANCEL
    showDialog(title, message, [
      { text: keep, style: 'cancel' },
      { text: leave, onPress: () => cancel(failed) },
    ])
  }

  return { canceling, askCancel }
}

/** 헤더 오른쪽 끝의 작은 회색 "가입 취소". 돌아온 사람에게는 "탈퇴하기" */
export default function CancelSignup({ returning, onPress, disabled }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={styles.button} accessibilityRole="button">
      <Text style={styles.text}>{(returning ? WITHDRAW : CANCEL).leave}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  // 헤더 여백 8 + 16 = 24라서 글씨 끝이 아래 내용과 맞는다
  button: { height: 44, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 11, letterSpacing: 0.6, color: colors.muted },
})
