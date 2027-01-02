import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { fetchToday } from '../../api/qna.js'

/** 홈 칸에 띄울 오늘의 질문. 홈에 돌아올 때마다 다시 읽는다. 아직 못 받았으면 undefined, 남은 질문이 없으면 null */
export default function useTodayQuestion(atHome) {
  const [question, setQuestion] = useState(undefined)

  useEffect(() => {
    if (!atHome) return undefined
    let current = true
    const load = () =>
      fetchToday()
        .then((next) => current && setQuestion(next))
        .catch(() => {})
    load()
    const sub = AppState.addEventListener('change', (state) => state === 'active' && load())
    return () => {
      current = false
      sub.remove()
    }
  }, [atHome])

  return question
}
