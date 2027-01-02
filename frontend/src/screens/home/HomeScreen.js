import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, View, AppState } from 'react-native'
import { Text } from '../../components/AppText.js'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import PixelIcon from '../../components/icons/PixelIcon.js'
import TabBar from '../../components/TabBar.js'
import { colors } from '../../theme/colors.js'
import { HOME_MOCK } from './homeMock.js'
import TopBar from './TopBar.js'
import InfoRow from './InfoRow.js'
import ReleaseSheet from './ReleaseSheet.js'
import RoomStage from './RoomStage.js'
import MissionCard from './MissionCard.js'
import DdayScreen from '../dday/DdayScreen.js'
import { ddayCount } from '../../utils/dday.js'
import usePetCare from './usePetCare.js'
import useStreak from './useStreak.js'
import useTodayQuestion from './useTodayQuestion.js'
import StreakPopup from './StreakPopup.js'
import PetNameSheet from './PetNameSheet.js'
import ShopScreen from '../shop/ShopScreen.js'
import { fetchHome } from '../../api/home.js'
import { hasServer } from '../../api/client.js'
import HomeLoading from './HomeLoading.js'
import CoinScreen from '../shop/CoinScreen.js'
import DecorScreen from '../decor/DecorScreen.js'
import CalendarScreen from '../calendar/CalendarScreen.js'
import RecordScreen from '../record/RecordScreen.js'
import TravelScreen from '../travel/TravelScreen.js'
import MyPageScreen from '../mypage/MyPageScreen.js'
import StudyScreen from '../study/StudyScreen.js'
import OutsideScreen from '../outside/OutsideScreen.js'
import { fetchStudyRoom } from '../../api/study.js'
import { MODAL_CLOSE_MS, NoticeContext } from '../notification/noticeContext.js'
import { listenPush, registerDevice } from '../../push/device.js'
import { readNotification } from '../../api/notifications.js'
import { showDialog } from '../../components/dialog.js'

// 아직 만들지 않은 화면으로 가는 자리. 화면이 생기면 실제 이동으로 바꾼다.
function goTo(screenName) {
  showDialog(screenName, '준비 중인 화면이에요')
}

// 앱을 열면 처음 보이는 홈(기본 방) 화면의 틀
export default function HomeScreen({ initialHome = HOME_MOCK, onLogout }) {
  const insets = useSafeAreaInsets()
  const [home, setHome] = useState(initialHome)
  const [ddayOpen, setDdayOpen] = useState(false)
  const [shopTab, setShopTab] = useState(null) // 열린 상점의 처음 탭. null이면 닫힘
  const [coinOpen, setCoinOpen] = useState(false)
  const [decorOpen, setDecorOpen] = useState(false)
  const [decorTab, setDecorTab] = useState('character')
  const [recordOpen, setRecordOpen] = useState(false)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [travelOpen, setTravelOpen] = useState(false)
  const [myPageOpen, setMyPageOpen] = useState(false)
  const [studyOpen, setStudyOpen] = useState(false)
  const [outsideOpen, setOutsideOpen] = useState(false)
  const [landing, setLanding] = useState(null) // 알림을 눌러 온 곳에서 바로 열 팝업: { to: 'mailbox' | 'cork', at }
  const atHome = !ddayOpen && !shopTab && !coinOpen && !decorOpen && !recordOpen && !calendarOpen && !travelOpen && !myPageOpen && !studyOpen && !outsideOpen
  const petCare = usePetCare(home.pet, setHome, { atHome, openSnackShop: () => setShopTab('snack') })
  const streak = useStreak(atHome)
  const todayQuestion = useTodayQuestion(atHome)
  const [startQuestion, setStartQuestion] = useState(null) // 기록 탭을 열면서 바로 띄울 질문
  const [streakOpen, setStreakOpen] = useState(false)

  const [loaded, setLoaded] = useState(!hasServer) // 서버의 홈 정보를 한 번이라도 받았는지
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0) // 올리면 홈 정보를 다시 받는다

  // 앱으로 돌아오면 그 사이 상대가 보낸 편지, 코인, 방 변경을 다시 받는다
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state === 'active' && setAttempt((n) => n + 1))
    return () => sub.remove()
  }, [])

  // 홈에 들어올 때 디데이 · 코인 · 캐릭터 · 방을 서버 값으로 맞춘다. 상대가 꾸민 것도 이때 반영된다 (펫은 usePetCare)
  useEffect(() => {
    if (loaded && !atHome && !outsideOpen) return
    let current = true
    fetchHome()
      .then((server) => {
        if (!server || !current) return
        setHome((cur) => ({
          ...cur,
          startedOn: server.startedOn,
          ddayTitle: server.ddayTitle,
          coins: server.coins,
          unreadNotifications: server.unreadNotifications,
          newLetters: server.newLetters,
          me: { ...cur.me, name: server.me.name ?? cur.me.name, character: server.me.character },
          partner: { ...cur.partner, name: server.partner.name ?? cur.partner.name, character: server.partner.character },
          room: { ...cur.room, ...server.room },
        }))
        setLoaded(true)
      })
      .catch(() => current && setLoadFailed(true))
    return () => {
      current = false
    }
  }, [atHome, outsideOpen, attempt])

  // 타이머를 켜 둔 채 앱을 다시 열면 바로 공부 화면으로 간다
  useEffect(() => {
    fetchStudyRoom()
      .then((room) => room.me.studying && setStudyOpen(true))
      .catch(() => {})
  }, [])

  // 상점 · 코인 충전 결과(코인, 간식 수)를 홈에 반영한다
  const applyWallet = ({ coins, snacks }) =>
    setHome((cur) => ({ ...cur, coins, pet: snacks == null ? cur.pet : { ...cur.pet, snacks } }))

  // 꾸미기에서 저장한 값(바뀐 것만)을 홈에 반영한다
  const applyDecor = ({ character, petAccessory, furniture, wall, floor, wallColor, floorColor }) =>
    setHome((cur) => ({
      ...cur,
      me: character ? { ...cur.me, character } : cur.me,
      pet: petAccessory !== undefined ? { ...cur.pet, accessory: petAccessory } : cur.pet,
      room: { ...cur.room, ...(furniture && { furniture }), ...(wall && { wall }), ...(floor && { floor }), ...(wallColor && { wallColor }), ...(floorColor && { floorColor }) },
    }))

  const closeScreens = () => {
    setStudyOpen(false)
    setOutsideOpen(false)
    setRecordOpen(false)
    setCalendarOpen(false)
    setTravelOpen(false)
    setMyPageOpen(false)
    setShopTab(null)
    setCoinOpen(false)
    setDecorOpen(false)
    setDdayOpen(false)
  }

  // 알림 종류에 맞는 화면으로 간다. 갈 화면이 없는 종류는 지금 화면에 남는다
  const openNotice = ({ type }) => {
    const target = { LETTER: 'outside', STUDY: 'study', BET: 'study', CALENDAR: 'calendar', PET: 'home', MISSION: 'home' }[type]
    if (!target) return
    const current = studyOpen ? 'study' : outsideOpen ? 'outside' : calendarOpen ? 'calendar' : travelOpen ? 'travel' : myPageOpen ? 'my' : atHome ? 'home' : 'other'
    const go = () => {
      setLanding(type === 'LETTER' ? { to: 'mailbox', at: Date.now() } : type === 'BET' ? { to: 'cork', at: Date.now() } : null)
      if (target === 'outside') setOutsideOpen(true)
      if (target === 'study') setStudyOpen(true)
      if (target === 'calendar') setCalendarOpen(true)
    }
    if (current === target || current === 'home') return go()
    // 화면(Modal)을 닫으면서 바로 다른 화면을 열면 검은 화면이 남을 수 있어 닫힌 뒤에 연다
    closeScreens()
    setTimeout(go, MODAL_CLOSE_MS)
  }
  const setUnreadNotifications = (count) => setHome((cur) => ({ ...cur, unreadNotifications: count }))

  // 푸시 구독은 한 번만 하고, 누를 때는 지금 화면을 아는 최신 openNotice를 쓴다
  const openNoticeRef = useRef(openNotice)
  openNoticeRef.current = openNotice
  useEffect(() => {
    registerDevice()
    return listenPush({
      onReceive: () => setHome((cur) => ({ ...cur, unreadNotifications: cur.unreadNotifications + 1 })),
      onTap: (data) => {
        if (data?.id) readNotification(data.id).catch(() => {})
        openNoticeRef.current(data ?? {})
      },
    })
  }, [])

  // 디데이 화면에서 저장한 값을 홈에 바로 반영한다
  const applyDdayChange = (changed) => setHome((cur) => ({ ...cur, ...changed }))
  // 마이페이지에서 저장한 내 애칭을 홈에 바로 반영한다
  const applyProfile = ({ nickname }) =>
    setHome((cur) => ({ ...cur, me: { ...cur.me, name: nickname } }))
  const defaultTitle = `${home.me.name} ♥ ${home.partner.name}`

  if (!loaded || !petCare.ready) {
    return (
      <HomeLoading
        failed={loadFailed || petCare.failed}
        onRetry={() => {
          setLoadFailed(false)
          setAttempt((n) => n + 1)
          petCare.reload()
        }}
        onLogout={onLogout}
      />
    )
  }

  return (
    <NoticeContext.Provider value={{ onOpen: openNotice, onUnread: setUnreadNotifications }}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <TopBar
          coins={home.coins}
          hasUnread={home.unreadNotifications > 0}
          onPressCoin={() => setShopTab('all')}
          onPressBuyCoin={() => setCoinOpen(true)}
        />

        <RoomStage
          home={home}
          petEvent={petCare.petEvent}
          onStudy={() => {
            setLanding(null)
            setStudyOpen(true)
          }}
          onPetPat={petCare.pat}
          onPetSnack={petCare.snack}
          onPetRename={petCare.openNaming}
          onPetAdopt={petCare.requestAdopt}
        >
          <View style={styles.top}>
            <InfoRow
              dday={home.startedOn ? ddayCount(home.startedOn) : null}
              title={home.ddayTitle || defaultTitle}
              newLetters={home.newLetters}
              onPressDday={() => setDdayOpen(true)}
              onPressLetters={() => {
                setLanding(null)
                setOutsideOpen(true)
              }}
            />
          </View>

          <View style={styles.bottom}>
            <Pressable
              onPress={() => {
                setDecorTab('character')
                setDecorOpen(true)
              }}
              style={styles.deco} accessibilityRole="button" accessibilityLabel="꾸미기">
              <PixelIcon name="hanger" width={21} />
              <Text style={styles.decoText}>꾸미기</Text>
            </Pressable>
            <MissionCard
              question={todayQuestion}
              streak={streak?.streak}
              onPressStreak={() => setStreakOpen(true)}
              onPressAction={() => {
                setStartQuestion(todayQuestion)
                setRecordOpen(true)
              }}
            />
          </View>
        </RoomStage>

        <TabBar
          current="home"
          onPressTab={(tab) => {
            if (tab.key === 'record') setRecordOpen(true)
            else if (tab.key === 'calendar') setCalendarOpen(true)
            else if (tab.key === 'travel') setTravelOpen(true)
            else if (tab.key === 'my') setMyPageOpen(true)
            else if (tab.key !== 'home') goTo(tab.label)
          }}
        />

        <StudyScreen
          visible={studyOpen}
          startWithCork={landing?.to === 'cork' && landing.at}
          me={home.me}
          partner={home.partner}
          pet={home.pet}
          coins={home.coins}
          hasUnread={home.unreadNotifications > 0}
          onPressCoin={() => {
            setStudyOpen(false)
            setShopTab('all')
          }}
          onPressBuyCoin={() => {
            setStudyOpen(false)
            setCoinOpen(true)
          }}
          onClose={() => setStudyOpen(false)}
        />

        <OutsideScreen
          visible={outsideOpen}
          startWithBox={landing?.to === 'mailbox' && landing.at}
          partner={home.partner}
          pet={home.pet}
          newLetters={home.newLetters}
          coins={home.coins}
          hasUnread={home.unreadNotifications > 0}
          onUnreadLetters={(count) => setHome((cur) => ({ ...cur, newLetters: count }))}
          onPressCoin={() => {
            setOutsideOpen(false)
            setShopTab('all')
          }}
          onPressBuyCoin={() => {
            setOutsideOpen(false)
            setCoinOpen(true)
          }}
          onPressTab={(tab) => {
            if (tab.key === 'home') setOutsideOpen(false)
            else if (tab.key === 'record') {
              setOutsideOpen(false)
              setRecordOpen(true)
            } else if (tab.key === 'calendar') {
              setOutsideOpen(false)
              setCalendarOpen(true)
            } else if (tab.key === 'travel') {
              setOutsideOpen(false)
              setTravelOpen(true)
            } else if (tab.key === 'my') {
              setOutsideOpen(false)
              setMyPageOpen(true)
            } else goTo(tab.label)
          }}
          onClose={() => setOutsideOpen(false)}
        />

        <StreakPopup visible={streakOpen} streak={streak} partnerName={home.partner.name} onClose={() => setStreakOpen(false)} />
        <PetNameSheet visible={petCare.namingOpen} name={home.pet.name} onCancel={petCare.closeNaming} onSave={petCare.rename} />
        <ReleaseSheet visible={petCare.releaseOpen} pet={home.pet} onCancel={petCare.closeRelease} onRelease={petCare.adopt} />

        <DdayScreen
          visible={ddayOpen}
          onClose={() => setDdayOpen(false)}
          startedOn={home.startedOn}
          title={home.ddayTitle}
          defaultTitle={defaultTitle}
          onChange={applyDdayChange}
        />

        <ShopScreen
          visible={shopTab != null}
          initialTab={shopTab ?? 'all'}
          coins={home.coins}
          snacks={home.pet.snacks}
          onChange={applyWallet}
          onClose={() => setShopTab(null)}
          onDecorate={(target) => {
            setShopTab(null)
            setDecorTab(target)
            setTimeout(() => setDecorOpen(true), MODAL_CLOSE_MS)
          }}
        />
        <DecorScreen
          visible={decorOpen}
          initialTab={decorTab}
          me={home.me}
          partner={home.partner}
          pet={home.pet}
          room={home.room}
          coins={home.coins}
          snacks={home.pet.snacks}
          onWalletChange={applyWallet}
          onSave={applyDecor}
          onClose={() => setDecorOpen(false)}
        />
        <CoinScreen visible={coinOpen} coins={home.coins} onChange={applyWallet} onClose={() => setCoinOpen(false)} />
        <RecordScreen
          visible={recordOpen}
          me={home.me}
          partner={home.partner}
          pet={home.pet}
          startedOn={home.startedOn}
          startQuestion={startQuestion}
          onStarted={() => setStartQuestion(null)}
          onPressTab={(tab) => {
            if (tab.key === 'home') setRecordOpen(false)
            else if (tab.key === 'calendar') {
              setRecordOpen(false)
              setCalendarOpen(true)
            } else if (tab.key === 'travel') {
              setRecordOpen(false)
              setTravelOpen(true)
            } else if (tab.key === 'my') {
              setRecordOpen(false)
              setMyPageOpen(true)
            }
          }}
          onClose={() => setRecordOpen(false)}
        />
        <CalendarScreen
          visible={calendarOpen}
          startedOn={home.startedOn}
          coins={home.coins}
          hasUnread={home.unreadNotifications > 0}
          onPressCoin={() => {
            setCalendarOpen(false)
            setShopTab('all')
          }}
          onPressBuyCoin={() => {
            setCalendarOpen(false)
            setCoinOpen(true)
          }}
          onPressTab={(tab) => {
            if (tab.key === 'home') setCalendarOpen(false)
            else if (tab.key === 'record') {
              setCalendarOpen(false)
              setRecordOpen(true)
            } else if (tab.key === 'travel') {
              setCalendarOpen(false)
              setTravelOpen(true)
            } else if (tab.key === 'my') {
              setCalendarOpen(false)
              setMyPageOpen(true)
            } else if (tab.key !== 'calendar') goTo(tab.label)
          }}
          onClose={() => setCalendarOpen(false)}
        />
        <TravelScreen
          visible={travelOpen}
          coins={home.coins}
          hasUnread={home.unreadNotifications > 0}
          onPressCoin={() => {
            setTravelOpen(false)
            setShopTab('all')
          }}
          onPressBuyCoin={() => {
            setTravelOpen(false)
            setCoinOpen(true)
          }}
          onPressTab={(tab) => {
            if (tab.key === 'home') setTravelOpen(false)
            else if (tab.key === 'record') {
              setTravelOpen(false)
              setRecordOpen(true)
            } else if (tab.key === 'calendar') {
              setTravelOpen(false)
              setCalendarOpen(true)
            } else if (tab.key === 'my') {
              setTravelOpen(false)
              setMyPageOpen(true)
            } else if (tab.key !== 'travel') goTo(tab.label)
          }}
          onClose={() => setTravelOpen(false)}
        />
        <MyPageScreen
          visible={myPageOpen}
          me={home.me}
          partner={home.partner}
          pet={home.pet}
          room={home.room}
          startedOn={home.startedOn}
          ddayTitle={home.ddayTitle}
          coins={home.coins}
          hasUnread={home.unreadNotifications > 0}
          onPressCoin={() => {
            setMyPageOpen(false)
            setShopTab('all')
          }}
          onPressBuyCoin={() => {
            setMyPageOpen(false)
            setCoinOpen(true)
          }}
          onWalletChange={applyWallet}
          onSaveDecor={applyDecor}
          onChangeDday={applyDdayChange}
          onUpdateProfile={applyProfile}
          onWithdraw={() => {
            setMyPageOpen(false)
            onLogout?.()
          }}
          onPressTab={(tab) => {
            if (tab.key === 'home') setMyPageOpen(false)
            else if (tab.key === 'record') {
              setMyPageOpen(false)
              setRecordOpen(true)
            } else if (tab.key === 'calendar') {
              setMyPageOpen(false)
              setCalendarOpen(true)
            } else if (tab.key === 'travel') {
              setMyPageOpen(false)
              setTravelOpen(true)
            } else if (tab.key !== 'my') goTo(tab.label)
          }}
          onClose={() => setMyPageOpen(false)}
        />
      </View>
    </NoticeContext.Provider>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottom: { position: 'absolute', left: 16, right: 16, bottom: 12, gap: 12 },
  deco: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingLeft: 10,
    paddingRight: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.96)',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  decoText: { fontSize: 12, color: colors.text },
})
