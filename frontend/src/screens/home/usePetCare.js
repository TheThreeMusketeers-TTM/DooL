import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { MAX_COMPANIONS, adoptEgg, careBlocker, feedSnack, fetchPet, predictCare, renamePet, strokePet } from '../../api/pet.js'
import { hasServer } from '../../api/client.js'
import { MAX_LEVEL } from '../../utils/petGrowth.js'
import { levelUpCoins } from '../../utils/reward.js'
import { showDialog } from '../../components/dialog.js'

const LEVEL_UP_DELAY_MS = 700 // 쓰다듬기·간식 연출이 끝난 뒤에 레벨 업을 보여준다
const NAMING_DELAY_MS = 1800 // "알이 깼어요!"를 본 다음에 이름을 묻는다

function levelUpText(level) {
  if (level === 2) return '알이 깼어요!'
  if (level >= MAX_LEVEL) return `다 컸어요! Lv.${level}`
  return `쑥 자랐어요! Lv.${level}`
}

// 돌보기로 바뀌는 값만. 실패해서 되돌릴 때 소품 같은 다른 값은 건드리지 않는다
const careFields = ({ level, exp, snacks, strokesLeft, snackFeedsLeft }) => ({ level, exp, snacks, strokesLeft, snackFeedsLeft })

/**
 * 펫 불러오기 · 쓰다듬기 · 간식 · 이름. 방에 보여줄 연출(petEvent)도 정한다.
 * 한 번 누른 처리가 끝나기 전에는 다시 누른 것을 무시한다.
 * @param {boolean} atHome 홈이 보이는지. 다른 화면에서 돌아오면 다시 불러온다
 */
export default function usePetCare(pet, setHome, { atHome, openSnackShop }) {
  const [petEvent, setPetEvent] = useState(null)
  const [namingOpen, setNamingOpen] = useState(false)
  const [releaseOpen, setReleaseOpen] = useState(false)
  const latest = useRef(pet) // 팝업 버튼은 나중에 눌리므로 그때의 펫을 본다
  latest.current = pet
  const busy = useRef(false)
  const seq = useRef(0)
  const version = useRef(0) // 펫을 바꿀 때마다 올린다. 그 전에 보낸 조회 결과는 버린다
  const loaded = useRef(!hasServer)
  const [ready, setReady] = useState(!hasServer) // 서버의 펫을 한 번이라도 받았는지
  const [failed, setFailed] = useState(false)

  const show = (type, text) => setPetEvent({ type, text, id: ++seq.current })
  const apply = useCallback((changes) => setHome((cur) => ({ ...cur, pet: { ...cur.pet, ...changes } })), [setHome])

  const load = useCallback(async () => {
    const started = version.current
    const next = await fetchPet()
    if (!next || started !== version.current) return
    loaded.current = true
    setReady(true)
    apply(next)
  }, [apply])

  const reload = useCallback(() => {
    if (busy.current) return
    setFailed(false)
    load().catch(() => {
      setFailed(true)
      show('message', '펫 정보를 불러오지 못했어요')
    })
  }, [load])

  useEffect(() => {
    // 첫 조회는 다른 화면이 먼저 열려 있어도 한다. 그러지 않으면 홈이 계속 기다린다
    if (!atHome && ready) return
    reload()
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && reload())
    return () => subscription.remove()
  }, [atHome, ready, reload])

  const explain = (code) => {
    if (code === 'STROKE_LIMIT') show('message', '오늘은 충분히 쓰다듬었어요')
    else if (code === 'SNACK_LIMIT') show('message', '오늘 간식은 다 먹었어요')
    else if (code === 'NO_SNACK')
      showDialog('간식이 없어요', '오늘의 질문에 답하거나 상점에서 간식을 살 수 있어요.', [
        { text: '닫기', style: 'cancel' },
        { text: '상점 가기', onPress: openSnackShop },
      ])
    else if (code === 'NETWORK') showDialog('서버에 연결하지 못했어요', '인터넷 연결을 확인하고 다시 시도해 주세요.')
    else showDialog('잠시 후 다시 시도해 주세요', '펫을 돌보지 못했어요.')
  }

  const care = async (kind) => {
    if (busy.current) return
    // 서버의 펫을 아직 못 받았으면 화면의 값을 믿을 수 없으니 먼저 다시 불러온다
    if (!loaded.current) return reload()
    const blocker = careBlocker(kind, pet)
    if (blocker) return explain(blocker)

    busy.current = true
    version.current += 1
    const before = careFields(pet)
    const { leveledUp: willLevelUp, ...predicted } = predictCare(kind, pet)
    // 레벨이 오를 때는 펫 종류를 서버에서 받아야 그릴 수 있어 응답을 기다린다
    if (!willLevelUp) apply(predicted)
    show(kind)
    try {
      const { leveledUp, ...next } = await (kind === 'pat' ? strokePet(pet) : feedSnack(pet))
      const hatched = leveledUp && before.level <= 1
      // 알이 깨면(상대가 먼저 깼어도) 펫 종류를 다시 받아야 한다. 못 받아도 돌보기는 성공한 것이다
      const needsKind = hasServer && before.level <= 1 && next.level > 1
      const revealed = needsKind ? await fetchPet().catch(() => null) : null
      if (needsKind && !revealed) loaded.current = false
      apply({ ...revealed, ...next })
      if (leveledUp) {
        const coins = levelUpCoins(next.level)
        setHome((cur) => ({ ...cur, coins: cur.coins + coins }))
        setTimeout(() => show('levelUp', `${levelUpText(next.level)} +${coins}코인`), LEVEL_UP_DELAY_MS)
      }
      if (hatched) setTimeout(() => setNamingOpen(true), LEVEL_UP_DELAY_MS + NAMING_DELAY_MS)
      if (leveledUp && next.level >= MAX_LEVEL) setTimeout(askAdopt, LEVEL_UP_DELAY_MS + NAMING_DELAY_MS)
    } catch (e) {
      apply(before)
      setPetEvent(null)
      explain(e.code)
      // 상대가 먼저 돌봐 값이 달라졌을 수 있다
      loaded.current = !hasServer
      load().catch(() => {})
    } finally {
      busy.current = false
    }
  }

  const roomFull = () => (latest.current.companions?.length ?? 0) >= MAX_COMPANIONS

  const adopt = async (release) => {
    setReleaseOpen(false)
    if (busy.current) return
    if (!loaded.current) return reload()
    busy.current = true
    version.current += 1
    try {
      apply(await adoptEgg(latest.current, release))
      show('message', '새 알이 왔어요!')
    } catch (e) {
      // 상대가 먼저 데려왔을 수 있으니 다시 받는다
      await load().catch(() => {})
      if (e.code === 'ROOM_FULL') setReleaseOpen(true)
      else if (e.code === 'NOT_GROWN') show('message', '이미 새 알이 왔어요')
      else showDialog('새 알을 데려오지 못했어요', '잠시 후 다시 시도해 주세요.')
    } finally {
      busy.current = false
    }
  }

  const askAdopt = () =>
    showDialog('새 알을 데려올까요?', '다 큰 펫은 방에서 계속 함께 살아요.', [
      { text: '나중에', style: 'cancel' },
      { text: '데려오기', onPress: () => (roomFull() ? setReleaseOpen(true) : adopt()) },
    ])

  const rename = async (name) => {
    setNamingOpen(false)
    version.current += 1
    try {
      apply({ name: (await renamePet(name)).name })
    } catch {
      showDialog('이름을 저장하지 못했어요', '잠시 후 다시 시도해 주세요.')
    }
  }

  return {
    ready,
    failed,
    reload,
    petEvent,
    pat: () => care('pat'),
    snack: () => care('snack'),
    namingOpen,
    openNaming: () => setNamingOpen(true),
    closeNaming: () => setNamingOpen(false),
    rename,
    // 방이 꽉 찼으면 확인창 대신 누구를 독립시킬지부터 고른다
    requestAdopt: () => (roomFull() ? setReleaseOpen(true) : askAdopt()),
    adopt,
    releaseOpen,
    closeRelease: () => setReleaseOpen(false),
  }
}
