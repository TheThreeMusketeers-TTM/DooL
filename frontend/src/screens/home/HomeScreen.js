import { useState } from 'react'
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

// 아직 만들지 않은 화면으로 가는 자리. 화면이 생기면 실제 이동으로 바꾼다.
function goTo(screenName) {
  Alert.alert(screenName, '준비 중인 화면이에요')
}

// 앱을 열면 처음 보이는 홈(기본 방) 화면의 틀
export default function HomeScreen({ initialHome = HOME_MOCK }) {
  const insets = useSafeAreaInsets()
  const [home, setHome] = useState(initialHome)
  const [ddayOpen, setDdayOpen] = useState(false)

  // 디데이 화면에서 저장한 값을 홈에 바로 반영한다
  const applyDdayChange = (changed) => setHome((cur) => ({ ...cur, ...changed }))
  const defaultTitle = `${home.me.name} ♥ ${home.partner.name}`

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <TopBar
        coins={home.coins}
        hasUnread={home.unreadNotifications > 0}
        onPressCoin={() => goTo('상점')}
        onPressBuyCoin={() => goTo('코인 구매')}
        onPressNotifications={() => goTo('알림')}
      />

      <RoomStage
        home={home}
        onStudy={() => goTo('공부방')}
        onPetPat={() => goTo('쓰다듬기')}
        onPetSnack={() => goTo('간식 주기')}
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
          <Pressable onPress={() => goTo('꾸미기')} style={styles.deco} accessibilityRole="button" accessibilityLabel="꾸미기">
            <PixelIcon name="hanger" width={21} />
            <Text style={styles.decoText}>꾸미기</Text>
          </Pressable>
          <MissionCard mission={home.mission} onPressAction={() => goTo('오늘의 미션')} />
        </View>
      </RoomStage>

      <TabBar current="home" onPressTab={(tab) => tab.key !== 'home' && goTo(tab.label)} />

      <DdayScreen
        visible={ddayOpen}
        onClose={() => setDdayOpen(false)}
        startedOn={home.startedOn}
        title={home.ddayTitle}
        defaultTitle={defaultTitle}
        onChange={applyDdayChange}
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
