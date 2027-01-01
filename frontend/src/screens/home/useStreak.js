import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { fetchStreak } from '../../api/reward.js'
import { showDialog } from '../../components/dialog.js'
import { rewardNotice } from '../../utils/reward.js'

/** 연속 달성 값. 홈에 돌아올 때마다 다시 읽고, 그사이 받은 보상이 있으면 알려준다 */
export default function useStreak(atHome) {
  const [streak, setStreak] = useState(null)
  const last = useRef(null)

  const load = useCallback(() => {
    fetchStreak()
      .then((next) => {
        const notice = rewardNotice(last.current, next)
        last.current = next
        setStreak(next)
        if (notice) showDialog('보상을 받았어요', notice)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!atHome) return
    load()
    const sub = AppState.addEventListener('change', (state) => state === 'active' && load())
    return () => sub.remove()
  }, [atHome, load])

  return streak
}
