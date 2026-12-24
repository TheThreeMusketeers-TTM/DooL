import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { monthDay, subject } from './letterDate.js'
import LetterRow from './LetterRow.js'
import { paperKey } from './paperKey.js'

const TABS = [
  { key: 'all', label: '전체', empty: '아직 받은 편지가 없어요' },
  { key: 'unread', label: '안 읽음', empty: '새로운 편지가 없어요' },
  { key: 'coming', label: '도착 예정', empty: '도착을 기다리는 편지가 없어요' },
]

// '2026-12-10T00:00:00' → '2026년 12월'
const monthOf = (time) => `${time.slice(0, 4)}년 ${Number(time.slice(5, 7))}월`

/** 편지함. 받은 편지를 달별로 모두 보여준다. 집 앞 화면 위에 덮인다 */
export default function LetterArchive({ mailbox, failed, onRetry, onOpen, onClose }) {
  const insets = useSafeAreaInsets()
  const [tab, setTab] = useState('all')

  // 새 편지와 읽은 편지를 합쳐 최근 것부터
  const received = mailbox ? [...mailbox.unread, ...mailbox.read].sort((a, b) => b.deliveredAt.localeCompare(a.deliveredAt) || b.id - a.id) : []
  const letters = tab === 'unread' ? received.filter((l) => !l.readAt) : received
  const count = tab === 'coming' ? mailbox?.coming.length : letters.length

  return (
    <View style={[StyleSheet.absoluteFill, styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.nav}>
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="뒤로">
          <Text style={styles.back}>‹</Text>
        </Pressable>
        <Text style={styles.heading}>편지함</Text>
      </View>

      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map(({ key, label }) => (
          <Pressable key={key} onPress={() => setTab(key)} style={[styles.tab, tab === key && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === key }}>
            <Text style={tab === key ? styles.tabTextOn : styles.tabText}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 16 }]}>
        {!mailbox && (
          <Pressable onPress={failed ? onRetry : undefined}>
            <Text style={styles.message}>{failed ? '불러오지 못했어요. 눌러서 다시 시도' : '불러오는 중…'}</Text>
          </Pressable>
        )}
        {mailbox && !count && <Text style={styles.message}>{TABS.find((t) => t.key === tab).empty}</Text>}

        {tab === 'coming'
          ? mailbox?.coming.map((letter) => (
              <LetterRow
                key={letter.id}
                icon="mailLocked"
                title={`${subject(letter.senderNickname)} 보낸 편지`}
                note={`${monthDay(letter.deliverOn)}에 도착해요`}
                right={<Text style={styles.dday}>D-{letter.daysLeft}</Text>}
              />
            ))
          : letters.map((letter, i) => (
              <View key={letter.id}>
                {(i === 0 || monthOf(letters[i - 1].deliveredAt) !== monthOf(letter.deliveredAt)) && <Text style={styles.month}>{monthOf(letter.deliveredAt)}</Text>}
                <LetterRow
                  highlight={!letter.readAt}
                  icon={letter.readAt ? `mailOpen_${paperKey(letter.paper)}` : 'mail'}
                  title={letter.title}
                  note={`${letter.senderNickname} · ${monthDay(letter.deliveredAt)}`}
                  preview={letter.content}
                  onPress={() => onOpen(letter)}
                />
              </View>
            ))}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.white },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  back: { fontSize: 30, lineHeight: 32, color: colors.text },
  heading: { fontSize: 18, color: colors.text },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 6 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.lineSoft },
  tabOn: { backgroundColor: colors.primary },
  tabText: { fontSize: 13, color: colors.text2 },
  tabTextOn: { fontSize: 13, color: colors.white },
  list: { paddingHorizontal: 16 },
  month: { marginTop: 12, marginBottom: 8, marginHorizontal: 4, fontSize: 12, color: colors.muted },
  message: { paddingVertical: 40, textAlign: 'center', fontSize: 13, color: colors.muted },
  dday: { fontSize: 17, color: colors.primaryText },
})
