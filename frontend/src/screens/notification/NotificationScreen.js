import { useEffect, useRef, useState } from 'react'
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import LineIcon from '../../components/icons/LineIcon.js'
import { colors } from '../../theme/colors.js'
import { deleteNotifications, fetchNotifications, readAllNotifications, readNotification } from '../../api/notifications.js'
import NoticeRow from './NoticeRow.js'
import NotificationSettings from './NotificationSettings.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const TABS = [
  { key: 'all', label: '전체', empty: '아직 알림이 없어요' },
  { key: 'unread', label: '안 읽음', empty: '안 읽은 알림이 없어요' },
  { key: 'read', label: '읽음', empty: '읽은 알림이 없어요' },
]
const TYPES = [
  { key: null, label: '모든 종류' },
  { key: 'LETTER', label: '편지' },
  { key: 'STUDY', label: '공부' },
  { key: 'BET', label: '내기' },
  { key: 'PET', label: '펫' },
]

/** 알림 전체 보기. 20개씩 받고, 끝까지 내리면 이어서 받는다 */
export default function NotificationScreen({ visible, onUnread, onOpen, onClose }) {
  const insets = useSafeAreaInsets()
  const [tab, setTab] = useState('all')
  const [type, setType] = useState(null) // null이면 모든 종류
  const [page, setPage] = useState(null) // { items, hasNext, unreadCount }
  const [failed, setFailed] = useState(false)
  const [picked, setPicked] = useState(null) // 고르는 중이면 고른 id 배열, 아니면 null
  const latest = useRef(0) // 탭을 바꾼 뒤에 늦게 온 응답은 버린다
  const loadingMore = useRef(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const items = page?.items ?? []
  const unread = page?.unreadCount ?? 0
  const selecting = picked !== null
  const allPicked = selecting && picked.length === items.length

  const load = (filter = tab, kind = type) => {
    const request = ++latest.current
    loadingMore.current = false
    setFailed(false)
    setPage(null)
    setPicked(null)
    fetchNotifications({ filter, type: kind })
      .then((next) => {
        if (request !== latest.current) return
        setPage(next)
        onUnread(next.unreadCount)
      })
      .catch(() => request === latest.current && setFailed(true))
  }

  const loadMore = () => {
    if (!page?.hasNext || loadingMore.current) return
    loadingMore.current = true
    const request = latest.current
    fetchNotifications({ filter: tab, type, before: items[items.length - 1] })
      .then((next) => {
        if (request !== latest.current) return
        setPage((cur) => ({ ...next, items: [...cur.items, ...next.items] }))
      })
      .catch(() => {})
      .finally(() => {
        if (request === latest.current) loadingMore.current = false
      })
  }

  useEffect(() => {
    if (visible) load('all', null)
    else {
      latest.current += 1
      setTab('all')
      setType(null)
      setPage(null)
      setPicked(null)
      setSettingsOpen(false)
    }
    // 열 때 한 번만 불러온다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const changeTab = (key) => {
    setTab(key)
    load(key)
  }

  const changeType = (key) => {
    setType(key)
    load(tab, key)
  }

  // 읽음 처리가 실패해도 화면 이동은 한다. 다음에 열면 서버 값으로 다시 맞춰진다
  const open = (item) => {
    if (!item.readAt) {
      setPage((cur) => ({ ...cur, unreadCount: cur.unreadCount - 1, items: cur.items.map((n) => (n.id === item.id ? { ...n, readAt: n.createdAt } : n)) }))
      onUnread(unread - 1)
      readNotification(item.id).catch(() => {})
    }
    onOpen(item)
  }

  const readAll = () => {
    readAllNotifications()
      .catch(() => {})
      .then(() => load())
  }

  const toggle = (id) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  const remove = () => {
    showDialog('알림 삭제', `${picked.length}개를 삭제할까요? 되돌릴 수 없어요`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: () =>
          deleteNotifications(picked)
            .then(() => load())
            .catch(() => showDialog('삭제하지 못했어요', '잠시 뒤에 다시 눌러 주세요')),
      },
    ])
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => (selecting ? setPicked(null) : onClose())}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.nav}>
          <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="뒤로">
            <Text style={styles.back}>‹</Text>
          </Pressable>
          <Text style={styles.heading}>알림</Text>
          <Pressable onPress={() => setSettingsOpen(true)} hitSlop={8} style={styles.gear} accessibilityRole="button" accessibilityLabel="알림 설정">
            <LineIcon name="settings" size={22} color={colors.text2} />
          </Pressable>
        </View>

        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map(({ key, label }) => (
            <Pressable key={key} onPress={() => changeTab(key)} style={[styles.tab, tab === key && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === key }}>
              <Text style={[styles.tabText, tab === key && styles.tabTextOn]}>
                {label}
                {key === 'unread' && !type && unread > 0 ? ` ${unread}` : ''}
              </Text>
            </Pressable>
          ))}
        </View>

        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.types}>
            {TYPES.map(({ key, label }) => (
              <Pressable key={label} onPress={() => changeType(key)} style={[styles.type, type === key && styles.typeOn]} accessibilityRole="button" accessibilityState={{ selected: type === key }}>
                <Text style={[styles.typeText, type === key && styles.typeTextOn]}>{label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {items.length > 0 && (
          <View style={styles.toolbar}>
            <Text style={styles.summary}>{selecting ? `${picked.length}개 선택` : unread > 0 ? `안 읽은 알림 ${unread}개` : '모두 읽었어요'}</Text>
            {!selecting && unread > 0 && (
              <Pressable onPress={readAll} style={[styles.tool, styles.toolMain]} accessibilityRole="button">
                <Text style={styles.actionText}>모두 읽음 표시</Text>
              </Pressable>
            )}
            <Pressable onPress={() => setPicked(selecting ? null : [])} style={styles.tool} accessibilityRole="button">
              <Text style={styles.cancelText}>{selecting ? '취소' : '선택'}</Text>
            </Pressable>
          </View>
        )}

        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          extraData={picked}
          contentContainerStyle={{ paddingBottom: selecting ? 16 : insets.bottom + 16 }}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <Pressable onPress={failed ? () => load() : undefined}>
              <Text style={styles.message}>{failed ? '불러오지 못했어요. 눌러서 다시 시도' : page ? TABS.find((t) => t.key === tab).empty : '불러오는 중…'}</Text>
            </Pressable>
          }
          ListFooterComponent={page?.hasNext ? <Text style={styles.more}>불러오는 중…</Text> : null}
          renderItem={({ item }) => (
            <NoticeRow
              item={item}
              selecting={selecting}
              selected={picked?.includes(item.id)}
              onPress={() => (selecting ? toggle(item.id) : open(item))}
              onLongPress={() => !selecting && setPicked([item.id])}
            />
          )}
        />

        {selecting && (
          <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <Pressable onPress={() => setPicked(allPicked ? [] : items.map((n) => n.id))} style={[styles.button, styles.pickAll]} accessibilityRole="button">
              <Text style={styles.actionText}>{allPicked ? '선택 해제' : '전체 선택'}</Text>
            </Pressable>
            <Pressable onPress={remove} disabled={!picked.length} style={[styles.button, styles.remove, !picked.length && styles.off]} accessibilityRole="button">
              <Text style={styles.removeText}>삭제</Text>
            </Pressable>
          </View>
        )}
        <NotificationSettings visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
      </View>
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  back: { fontSize: 30, lineHeight: 32, color: colors.text },
  heading: { flex: 1, fontSize: 18, color: colors.text },
  gear: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line },
  summary: { flex: 1, fontSize: 13, color: colors.text2 },
  tool: { minHeight: 34, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  toolMain: { borderColor: colors.primarySoft, backgroundColor: colors.primarySoft },
  actionText: { fontSize: 13, color: colors.primaryText },
  cancelText: { fontSize: 13, color: colors.text2 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  tabOn: { borderBottomColor: colors.primary },
  tabText: { fontSize: 14, color: colors.muted },
  tabTextOn: { color: colors.primaryText },
  types: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  type: { paddingHorizontal: 13, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.lineSoft },
  typeOn: { backgroundColor: colors.primary },
  typeText: { fontSize: 12, color: colors.text2 },
  typeTextOn: { color: colors.white },
  message: { paddingVertical: 40, textAlign: 'center', fontSize: 13, color: colors.muted },
  more: { paddingVertical: 14, textAlign: 'center', fontSize: 12, color: colors.muted },
  bar: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line },
  button: { flex: 1, minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pickAll: { backgroundColor: colors.primarySoft },
  remove: { backgroundColor: colors.danger },
  removeText: { fontSize: 14, color: colors.white },
  off: { opacity: 0.4 },
})
