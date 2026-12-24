import { useContext, useEffect, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors, floatShadow } from '../../theme/colors.js'
import { fetchNotifications, readNotification } from '../../api/notifications.js'
import { NoticeContext } from './noticeContext.js'
import NoticeRow from './NoticeRow.js'

const RECENT = 4

/** 종 아래에 뜨는 최근 알림. 나머지는 전체 보기에서 본다 */
export default function NotificationPopup({ visible, onOpen, onSeeAll, onClose }) {
  const insets = useSafeAreaInsets()
  const { onUnread } = useContext(NoticeContext)
  const [page, setPage] = useState(null)
  const [failed, setFailed] = useState(false)

  const load = () => {
    setFailed(false)
    fetchNotifications()
      .then((next) => {
        setPage(next)
        onUnread(next.unreadCount)
      })
      .catch(() => setFailed(true))
  }

  useEffect(() => {
    if (visible) load()
    else setPage(null)
    // 열 때 한 번만 불러온다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const open = (item) => {
    if (!item.readAt) {
      onUnread(page.unreadCount - 1)
      readNotification(item.id).catch(() => {})
    }
    onOpen(item)
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[StyleSheet.absoluteFill, styles.dim]} onPress={onClose} accessibilityLabel="닫기" />
      <View style={[styles.box, { top: insets.top + 50 }]}>
        <View style={styles.head}>
          <Text style={styles.heading}>알림</Text>
          {page?.unreadCount > 0 && <Text style={styles.count}>안 읽음 {page.unreadCount}</Text>}
        </View>
        <ScrollView style={styles.scroll}>
          {!page && (
            <Pressable onPress={failed ? load : undefined}>
              <Text style={styles.message}>{failed ? '불러오지 못했어요. 눌러서 다시 시도' : '불러오는 중…'}</Text>
            </Pressable>
          )}
          {page?.items.length === 0 && <Text style={styles.message}>아직 알림이 없어요</Text>}
          {page?.items.slice(0, RECENT).map((item) => (
            <NoticeRow key={item.id} compact item={item} onPress={() => open(item)} />
          ))}
        </ScrollView>
        <Pressable onPress={onSeeAll} style={styles.all} accessibilityRole="button">
          <Text style={styles.allText}>전체 보기</Text>
        </Pressable>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  dim: { backgroundColor: 'rgba(30, 26, 40, 0.25)' },
  box: { position: 'absolute', left: 12, right: 12, maxHeight: '70%', borderRadius: 18, overflow: 'hidden', backgroundColor: colors.white, ...floatShadow },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 },
  heading: { fontSize: 16, color: colors.text },
  count: { fontSize: 12, color: colors.primaryText },
  scroll: { flexShrink: 1 },
  message: { paddingVertical: 28, textAlign: 'center', fontSize: 13, color: colors.muted },
  all: { paddingVertical: 13, alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.line },
  allText: { fontSize: 14, color: colors.primaryText },
})
