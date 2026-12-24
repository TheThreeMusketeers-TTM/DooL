import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { monthDay, subject } from './letterDate.js'
import LetterRow from './LetterRow.js'
import { paperKey } from './paperKey.js'

const RECENT = 2 // 팝업에는 최근에 읽은 편지만. 나머지는 편지함에서 본다

/** 우체통 팝업: 새 편지 / 곧 도착할 편지 / 읽은 편지 */
export default function MailboxSheet({ visible, mailbox, failed, onRetry, onOpen, onOpenArchive, onClose, children }) {
  const insets = useSafeAreaInsets()
  const empty = mailbox && !mailbox.unread.length && !mailbox.coming.length && !mailbox.read.length

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="닫기" />
        <View style={[styles.box, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={styles.head}>
            <Text style={styles.heading}>우체통</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="닫기">
              <Text style={styles.close}>✕</Text>
            </Pressable>
          </View>

          <ScrollView>
            {!mailbox && (
              <Pressable onPress={failed ? onRetry : undefined} style={styles.message}>
                <Text style={styles.note}>{failed ? '불러오지 못했어요. 눌러서 다시 시도' : '불러오는 중…'}</Text>
              </Pressable>
            )}
            {empty && <Text style={[styles.note, styles.message]}>아직 온 편지가 없어요</Text>}

            {!!mailbox?.unread.length && <Text style={styles.section}>새 편지 {mailbox.unread.length}</Text>}
            {mailbox?.unread.map((letter) => (
              <LetterRow
                key={letter.id}
                highlight
                icon="mail"
                title={letter.title}
                note={`${letter.senderNickname} · ${monthDay(letter.deliveredAt)} 도착`}
                onPress={() => onOpen(letter)}
                right={<Text style={styles.read}>읽기</Text>}
              />
            ))}

            {!!mailbox?.coming.length && <Text style={styles.section}>곧 도착할 편지</Text>}
            {mailbox?.coming.map((letter) => (
              <LetterRow
                key={letter.id}
                icon="mailLocked"
                title={`${subject(letter.senderNickname)} 보낸 편지`}
                note="제목과 내용은 도착하면 볼 수 있어요"
                right={<Text style={styles.dday}>D-{letter.daysLeft}</Text>}
              />
            ))}

            {!!mailbox?.read.length && <Text style={styles.section}>최근에 읽은 편지</Text>}
            {mailbox?.read.slice(0, RECENT).map((letter) => (
              <LetterRow
                key={letter.id}
                icon={`mailOpen_${paperKey(letter.paper)}`}
                title={letter.title}
                note={letter.content.replace(/\s+/g, ' ')}
                onPress={() => onOpen(letter)}
                right={<Text style={styles.date}>{monthDay(letter.deliveredAt)}</Text>}
              />
            ))}
          </ScrollView>
          {!!mailbox && !empty && (
            <Pressable onPress={onOpenArchive} style={styles.all} accessibilityRole="button">
              <Text style={styles.allText}>편지함 전체 보기</Text>
            </Pressable>
          )}
        </View>
      </View>
      {/* 읽는 편지는 팝업 위에 뜬다 */}
      {children}
    </Modal>
  )
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(30, 26, 40, 0.45)' },
  box: { maxHeight: '75%', paddingTop: 18, paddingHorizontal: 16, borderTopLeftRadius: 22, borderTopRightRadius: 22, backgroundColor: colors.white },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  heading: { fontSize: 17, color: colors.text },
  close: { fontSize: 18, color: colors.muted },
  section: { marginTop: 14, marginBottom: 8, marginHorizontal: 4, fontSize: 12, color: colors.muted },
  message: { paddingVertical: 28, textAlign: 'center', alignItems: 'center' },
  note: { fontSize: 12, color: colors.muted },
  read: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 11, overflow: 'hidden', fontSize: 12, color: colors.white, backgroundColor: colors.primary },
  dday: { fontSize: 17, color: colors.primaryText },
  date: { alignSelf: 'flex-start', fontSize: 11, color: colors.muted },
  all: { marginTop: 8, paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: colors.primarySoft },
  allText: { fontSize: 14, color: colors.primaryText },
})
