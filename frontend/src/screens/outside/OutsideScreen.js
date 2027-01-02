import { useCallback, useEffect, useRef, useState } from 'react'
import { Modal, Pressable, StyleSheet, View, AppState } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import PixelIcon from '../../components/icons/PixelIcon.js'
import TabBar from '../../components/TabBar.js'
import { colors, floatShadow } from '../../theme/colors.js'
import { fetchMailbox, readLetter } from '../../api/letters.js'
import TopBar from '../home/TopBar.js'
import { PetBubble } from '../home/PetEffects.js'
import TapArrow from './TapArrow.js'
import LetterArchive from './LetterArchive.js'
import LetterView from './LetterView.js'
import MailboxSheet from './MailboxSheet.js'
import OutsideScene from './OutsideScene.js'
import WriteLetter from './WriteLetter.js'
import { OUTSIDE_SPOTS } from './outsideShapes.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const BOX = 160 // 말풍선·숫자를 가운데 맞추는 칸의 폭

/** 집 앞. 우체통에서 편지를 읽고, 편지 쓰기로 간다 */
export default function OutsideScreen({ visible, partner, pet, newLetters, coins, hasUnread, onUnreadLetters, onPressCoin, onPressBuyCoin, onPressTab, onClose, startWithBox }) {
  const insets = useSafeAreaInsets()
  const [mailbox, setMailbox] = useState(null)
  const [failed, setFailed] = useState(false)
  const [boxOpen, setBoxOpen] = useState(false)
  const [letter, setLetter] = useState(null) // 읽고 있는 편지
  const opening = useRef(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [bubble, setBubble] = useState(null)
  const [writing, setWriting] = useState(false)

  // 받아 오기 전에는 홈이 알고 있던 새 편지 수를 보여준다
  const unread = mailbox ? mailbox.unread.length : newLetters

  const load = useCallback(() => {
    setFailed(false)
    fetchMailbox()
      .then(setMailbox)
      .catch(() => setFailed(true))
  }, [])

  useEffect(() => {
    if (visible && startWithBox) setBoxOpen(true)
  }, [visible, startWithBox])

  useEffect(() => {
    if (visible) load()
    else {
      setMailbox(null)
      setBoxOpen(false)
      setLetter(null)
      setArchiveOpen(false)
      setBubble(null)
      setWriting(false)
    }
  }, [visible, load])

  // 앱으로 돌아오면 그 사이 온 편지를 받는다. 못 받으면 보이던 우체통을 그대로 둔다
  useEffect(() => {
    if (!visible) return undefined
    const sub = AppState.addEventListener('change', (state) => state === 'active' && fetchMailbox().then(setMailbox).catch(() => {}))
    return () => sub.remove()
  }, [visible])

  useEffect(() => {
    if (mailbox) onUnreadLetters(mailbox.unread.length)
    // 우체통 내용이 바뀔 때만 홈에 알린다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mailbox])

  const open = async (target) => {
    if (opening.current) return
    opening.current = true
    try {
      const opened = target.readAt ? target : await readLetter(target.id)
      setLetter(opened)
      if (!target.readAt) {
        setMailbox((cur) => cur && { ...cur, unread: cur.unread.filter((l) => l.id !== opened.id), read: [opened, ...cur.read] })
      }
    } catch {
      showDialog('편지를 열지 못했어요', '잠시 뒤에 다시 눌러 주세요')
    } finally {
      opening.current = false
    }
  }

  const openBox = () => {
    if (!mailbox) load()
    setBoxOpen(true)
  }

  // 새 편지가 있으면 말풍선이 이미 떠 있어서, 없을 때만 알려준다
  const tapPet = () => {
    if (!unread) setBubble({ id: Date.now(), text: '새로운 편지가 없어요' })
  }

  const letterView = letter && <LetterView key={letter.id} letter={letter} onClose={() => setLetter(null)} />

  // 뒤로 가기는 위에 덮인 것부터 닫는다
  const goBack = () => {
    if (letter) setLetter(null)
    else if (archiveOpen) setArchiveOpen(false)
    else onClose()
  }

  const openArchive = () => {
    setBoxOpen(false)
    setArchiveOpen(true)
  }

  const overlay = (at) => {
    if (!unread) {
      return (
        bubble && (
          <View style={[styles.anchor, at(OUTSIDE_SPOTS.say.x, OUTSIDE_SPOTS.say.y)]} pointerEvents="none">
            <PetBubble key={bubble.id} text={bubble.text} />
          </View>
        )
      )
    }
    const say = at(OUTSIDE_SPOTS.say.x, OUTSIDE_SPOTS.say.y)
    const count = at(OUTSIDE_SPOTS.count.x, OUTSIDE_SPOTS.count.y)
    return (
      <>
        <View style={[styles.above, { left: say.left - BOX / 2, top: say.top - BOX }]} pointerEvents="none">
          <View style={styles.say}>
            <Text style={styles.sayText}>{'편지 왔어!\n우체통을 눌러 봐'}</Text>
          </View>
          <View style={styles.tail} />
        </View>
        <View style={[styles.above, { left: count.left - BOX / 2, top: count.top - BOX }]} pointerEvents="box-none">
          <TapArrow />
          <Pressable onPress={openBox} style={styles.count} accessibilityRole="button" accessibilityLabel={`새 편지 ${unread}통`}>
            <PixelIcon name="mail" width={21} />
            <Text style={styles.countText}>{unread}</Text>
          </Pressable>
        </View>
      </>
    )
  }

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={goBack}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <TopBar coins={coins} hasUnread={hasUnread} onPressCoin={onPressCoin} onPressBuyCoin={onPressBuyCoin} />

        <View style={styles.stage}>
          <OutsideScene pet={pet} hasMail={unread > 0} onPressMailbox={openBox} onPressPet={tapPet} overlay={overlay} />
          <Pressable onPress={onClose} hitSlop={6} style={styles.home} accessibilityRole="button" accessibilityLabel="집으로">
            <PixelIcon name="house" width={24} />
            <Text style={styles.homeText}>집으로</Text>
          </Pressable>
          <Pressable onPress={() => setWriting(true)} style={styles.write} accessibilityRole="button">
            <PixelIcon name="pencil" width={20} />
            <Text style={styles.writeText}>편지 쓰기</Text>
          </Pressable>
        </View>

        <TabBar current="home" onPressTab={onPressTab} />

        <MailboxSheet visible={boxOpen} mailbox={mailbox} failed={failed} onRetry={load} onOpen={open} onOpenArchive={openArchive} onClose={() => (letter ? setLetter(null) : setBoxOpen(false))}>
          {boxOpen && letterView}
        </MailboxSheet>
        {archiveOpen && <LetterArchive mailbox={mailbox} failed={failed} onRetry={load} onOpen={open} onClose={() => setArchiveOpen(false)} />}
        {!boxOpen && letterView}
        <WriteLetter visible={writing} partner={partner} onClose={() => setWriting(false)} />
      </View>
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  stage: { flex: 1 },
  home: { position: 'absolute', top: 8, right: 16, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingLeft: 9, paddingRight: 12, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.94)', ...floatShadow },
  homeText: { fontSize: 13, color: colors.primaryText },
  write: { position: 'absolute', left: 16, right: 16, bottom: 12, minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, backgroundColor: colors.primary, ...floatShadow },
  writeText: { fontSize: 15, color: colors.white },
  anchor: { position: 'absolute' },
  above: { position: 'absolute', width: BOX, height: BOX, alignItems: 'center', justifyContent: 'flex-end' },
  say: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, backgroundColor: colors.white, ...floatShadow },
  sayText: { fontSize: 12, lineHeight: 17, textAlign: 'center', color: colors.text },
  tail: { width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 7, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: colors.white },
  count: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 9, backgroundColor: colors.white, ...floatShadow },
  countText: { fontSize: 13, color: colors.danger },
})
