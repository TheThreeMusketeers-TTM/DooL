import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { discardStudy, fetchStudyBoard, fetchStudyRoom, startStudy, stopStudy } from '../../api/study.js'
import { liveSeconds } from '../../utils/studyTime.js'

const POLL_MS = 30000
const STALE_SECONDS = 3 * 60 * 60 // 이보다 오래 켜진 타이머는 다시 들어올 때 저장할지 묻는다

// 공부방의 서버 값과 1초마다 흐르는 시간. open일 때만 불러온다
export default function useStudy(open) {
  const [data, setData] = useState(null) // { room, fetchedAt }
  const [board, setBoard] = useState(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [staleSeconds, setStaleSeconds] = useState(0)
  const reentered = useRef(false) // 화면에 새로 들어왔거나 앱으로 돌아왔는지. 보고 있는 동안에는 묻지 않는다
  const [now, setNow] = useState(Date.now())
  const version = useRef(0) // 시작·그만 뒤에 늦게 온 조회 결과는 버린다

  const apply = (room) => {
    const at = Date.now()
    setData({ room, fetchedAt: at })
    setNow(at)
  }

  const loadBoard = useCallback(() => fetchStudyBoard().then(setBoard).catch(() => {}), [])

  const load = useCallback(() => {
    const mine = version.current
    fetchStudyRoom()
      .then((room) => {
        if (mine !== version.current) return
        apply(room)
        setFailed(false)
        if (!reentered.current) return
        reentered.current = false
        if (room.me.studying && room.me.sessionSeconds >= STALE_SECONDS) setStaleSeconds(room.me.sessionSeconds)
      })
      .catch(() => setFailed(true))
    loadBoard()
  }, [loadBoard])

  // 열려 있는 동안 상대의 상태를 가끔 다시 읽고, 앱으로 돌아오면 바로 맞춘다
  useEffect(() => {
    if (!open) return undefined
    reentered.current = true
    load()
    const tick = setInterval(() => setNow(Date.now()), 1000)
    const poll = setInterval(load, POLL_MS)
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') reentered.current = true
      if (state === 'active') load()
    })
    return () => {
      clearInterval(tick)
      clearInterval(poll)
      sub.remove()
    }
  }, [open, load])

  const send = async (call) => {
    setBusy(true)
    try {
      const room = await call()
      version.current += 1
      apply(room)
      setFailed(false)
      loadBoard()
    } finally {
      setBusy(false)
    }
  }

  const member = (who) => {
    const m = data?.room[who]
    return { studying: Boolean(m?.studying), ...(m ? liveSeconds(m, data.fetchedAt, now) : { session: 0, today: 0 }) }
  }

  return {
    loaded: data != null,
    failed,
    busy,
    me: member('me'),
    partner: member('partner'),
    board,
    reload: load,
    reloadBoard: loadBoard,
    start: () => send(startStudy),
    stop: () => send(stopStudy),
    discard: () => send(discardStudy),
    staleSeconds,
    clearStale: () => setStaleSeconds(0),
  }
}
