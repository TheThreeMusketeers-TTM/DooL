import { useRef, useState } from 'react'
import { Alert, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import PixelIcon from '../../components/icons/PixelIcon.js'
import TabBar from '../../components/TabBar.js'
import { colors } from '../../theme/colors.js'
import { HOME_MOCK } from './homeMock.js'
import TopBar from './TopBar.js'
import InfoRow from './InfoRow.js'
import RoomStage from './RoomStage.js'
import MissionCard from './MissionCard.js'
import DdayScreen from '../dday/DdayScreen.js'
import { ddayCount } from '../../utils/dday.js'
import { MAX_LEVEL } from '../../utils/petGrowth.js'
import { feedSnack, strokePet } from '../../api/pet.js'
import ShopScreen from '../shop/ShopScreen.js'
import CoinScreen from '../shop/CoinScreen.js'
import DecorScreen from '../decor/DecorScreen.js'
import CalendarScreen from '../calendar/CalendarScreen.js'
import TravelScreen from '../travel/TravelScreen.js'

// 아직 만들지 않은 화면으로 가는 자리. 화면이 생기면 실제 이동으로 바꾼다.
function goTo(screenName) {
  Alert.alert(screenName, '준비 중인 화면이에요')
}

const LEVEL_UP_DELAY_MS = 700 // 쓰다듬기·간식 연출이 끝난 뒤에 레벨 업을 보여준다

function levelUpText(level) {
  if (level === 2) return '알이 깼어요!'
  if (level >= MAX_LEVEL) return `다 컸어요! Lv.${level}`
  return `쑥 자랐어요! Lv.${level}`
}

/**
 * 펫 쓰다듬기·간식. 결과로 펫 상태를 바꾸고, 방에 보여줄 연출(petEvent)을 정한다.
 * 한 번 누른 처리가 끝나기 전에는 다시 누른 것을 무시한다.
 */
function usePetCare(pet, setHome, openSnackShop) {
  const [petEvent, setPetEvent] = useState(null)
  const busy = useRef(false)
  const seq = useRef(0)
  const show = (type, text) => setPetEvent({ type, text, id: ++seq.current })

  const care = async (kind) => {
    if (busy.current) return
    busy.current = true
    try {
      const { leveledUp, ...next } = await (kind === 'pat' ? strokePet(pet) : feedSnack(pet))
      setHome((cur) => ({ ...cur, pet: { ...cur.pet, ...next } }))
      show(kind)
      if (leveledUp) setTimeout(() => show('levelUp', levelUpText(next.level)), LEVEL_UP_DELAY_MS)
    } catch (e) {
      if (e.code === 'STROKE_LIMIT') show('message', '오늘은 충분히 쓰다듬었어요')
      else if (e.code === 'NO_SNACK')
        Alert.alert('간식이 없어요', '미션을 하거나 상점에서 간식을 살 수 있어요.', [
          { text: '닫기', style: 'cancel' },
          { text: '상점 가기', onPress: openSnackShop },
        ])
      else Alert.alert('잠시 후 다시 시도해 주세요', '펫을 돌보지 못했어요.')
    } finally {
      busy.current = false
    }
  }

  return { petEvent, pat: () => care('pat'), snack: () => care('snack') }
}

// 앱을 열면 처음 보이는 홈(기본 방) 화면의 틀
export default function HomeScreen({ initialHome = HOME_MOCK }) {
  const insets = useSafeAreaInsets()
  const [home, setHome] = useState(initialHome)
  const [ddayOpen, setDdayOpen] = useState(false)
  const [shopTab, setShopTab] = useState(null) // 열린 상점의 처음 탭. null이면 닫힘
  const [coinOpen, setCoinOpen] = useState(false)
  const [decorOpen, setDecorOpen] = useState(false)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [travelOpen, setTravelOpen] = useState(false)
  const petCare = usePetCare(home.pet, setHome, () => setShopTab('snack'))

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

  // 디데이 화면에서 저장한 값을 홈에 바로 반영한다
  const applyDdayChange = (changed) => setHome((cur) => ({ ...cur, ...changed }))
  const defaultTitle = `${home.me.name} ♥ ${home.partner.name}`

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <TopBar
        coins={home.coins}
        hasUnread={home.unreadNotifications > 0}
        onPressCoin={() => setShopTab('all')}
        onPressBuyCoin={() => setCoinOpen(true)}
        onPressNotifications={() => goTo('알림')}
      />

      <RoomStage
        home={home}
        petEvent={petCare.petEvent}
        onStudy={() => goTo('공부방')}
        onPetPat={petCare.pat}
        onPetSnack={petCare.snack}
      >
        <View style={styles.top}>
          <InfoRow
            dday={ddayCount(home.startedOn)}
            title={home.ddayTitle || defaultTitle}
            newLetters={home.newLetters}
            onPressDday={() => setDdayOpen(true)}
            onPressLetters={() => goTo('집 앞')}
          />
        </View>

        <View style={styles.bottom}>
          <Pressable onPress={() => setDecorOpen(true)} style={styles.deco} accessibilityRole="button" accessibilityLabel="꾸미기">
            <PixelIcon name="hanger" width={21} />
            <Text style={styles.decoText}>꾸미기</Text>
          </Pressable>
          <MissionCard mission={home.mission} onPressAction={() => goTo('오늘의 미션')} />
        </View>
      </RoomStage>

      <TabBar
        current="home"
        onPressTab={(tab) => {
          if (tab.key === 'calendar') setCalendarOpen(true)
          else if (tab.key === 'travel') setTravelOpen(true)
          else if (tab.key !== 'home') goTo(tab.label)
        }}
      />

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
      />
      <DecorScreen
        visible={decorOpen}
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
        onPressNotifications={() => goTo('알림')}
        onPressTab={(tab) => {
          if (tab.key === 'home') setCalendarOpen(false)
          else if (tab.key === 'travel') {
            setCalendarOpen(false)
            setTravelOpen(true)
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
        onPressNotifications={() => goTo('알림')}
        onPressTab={(tab) => {
          if (tab.key === 'home') setTravelOpen(false)
          else if (tab.key === 'calendar') {
            setTravelOpen(false)
            setCalendarOpen(true)
          } else if (tab.key !== 'travel') goTo(tab.label)
        }}
        onClose={() => setTravelOpen(false)}
      />
    </View>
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
