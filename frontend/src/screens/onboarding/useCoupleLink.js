import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { connectCouple, getInviteCode, isCoupleConnected } from '../../api/couple.js'
import { authErrorMessage } from '../auth/authMessages.js'

const CHECK_MS = 3000
const FAILS_TO_WARN = 2 // 한 번 끊긴 것은 알리지 않는다

/**
 * 커플 연결·연결 대기 화면이 같이 쓰는 서버 일.
 * 3초마다 짝꿍이 내 코드로 연결했는지 확인하고, 내 코드가 없거나 만료됐으면 새로 받는다.
 * 앱이 뒤로 가 있으면 멈추고, 돌아오면 바로 확인한다.
 * @param {boolean} waiting 연결 대기 화면인지
 * @param {() => void} onConnected 연결됐을 때 한 번 부른다
 */
export default function useCoupleLink(waiting, onConnected) {
  const [invite, setInvite] = useState(null) // { code, until } until: 만료되는 시각(ms)
  const [problem, setProblem] = useState(null) // 코드를 못 받았거나 확인이 계속 안 될 때의 안내
  const inviteRef = useRef(null)
  const latest = useRef(null)
  latest.current = { waiting, onConnected }
  const done = useRef(false)

  const finish = useCallback(() => {
    if (done.current) return
    done.current = true
    latest.current.onConnected()
  }, [])

  useEffect(() => {
    let current = true // 화면을 나간 뒤 늦게 온 응답은 버린다
    let timer = null
    let checking = false
    let paused = false
    let fails = 0

    const check = async () => {
      if (checking || done.current) return
      checking = true
      clearTimeout(timer)
      try {
        const connected = await isCoupleConnected(latest.current.waiting)
        if (!current) return
        if (connected) {
          finish()
          return
        }
        if (!inviteRef.current || inviteRef.current.until <= Date.now()) {
          const { code, remainingSeconds } = await getInviteCode()
          if (!current) return
          inviteRef.current = { code, until: Date.now() + remainingSeconds * 1000 }
          setInvite(inviteRef.current)
        }
        fails = 0
        setProblem(null)
      } catch (e) {
        if (!current) return
        fails += 1
        // 확인하고 코드를 받는 사이에 연결됐으면 다음 확인에서 넘어간다
        if (e.code !== 'ALREADY_COUPLED' && (!inviteRef.current || fails >= FAILS_TO_WARN)) setProblem(authErrorMessage(e))
      } finally {
        checking = false
        if (current && !paused && !done.current) timer = setTimeout(check, CHECK_MS)
      }
    }

    check()
    // 공유 창이 떴을 때(iOS inactive)는 멈추지 않는다
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        paused = true
        clearTimeout(timer)
      } else if (state === 'active') {
        paused = false
        check()
      }
    })
    return () => {
      current = false
      clearTimeout(timer)
      sub.remove()
    }
  }, [finish])

  /** 짝꿍 코드로 연결한다. 실패하면 안내 문구를, 연결되면 null을 돌려준다 */
  const connect = async (code) => {
    try {
      await connectCouple(code)
    } catch (e) {
      if (e.code !== 'ALREADY_COUPLED') return authErrorMessage(e)
    }
    finish()
    return null
  }

  return { invite, problem, connect }
}
