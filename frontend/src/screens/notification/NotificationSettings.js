import { useCallback, useEffect, useState } from 'react'
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { fetchNotificationSettings, saveNotificationSettings } from '../../api/notifications.js'
import { isPushBlocked } from '../../push/device.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const TYPES = [
  { key: 'LETTER', label: '편지', note: '편지가 도착했을 때' },
  { key: 'STUDY', label: '공부', note: '상대가 그날 처음 공부를 시작했을 때' },
  { key: 'BET', label: '내기', note: '내기 결과가 나왔을 때' },
  { key: 'PET', label: '펫', note: '펫 레벨이 올랐을 때' },
]
const QUIET_DEFAULT = { quietStart: '23:00', quietEnd: '08:00' }

// '23:00' 또는 '23:00:00'에서 시를 옮긴다
const shiftHour = (time, step) => `${String((Number(time.slice(0, 2)) + step + 24) % 24).padStart(2, '0')}:00`

function Row({ label, note, value, onChange, disabled }) {
  return (
    <View style={[styles.row, disabled && styles.off]}>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {!!note && <Text style={styles.note}>{note}</Text>}
      </View>
      <Switch value={value} onValueChange={onChange} disabled={disabled} accessibilityLabel={label} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.white} />
    </View>
  )
}

function Hour({ label, time, onChange }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, styles.text]}>{label}</Text>
      <Pressable onPress={() => onChange(shiftHour(time, -1))} hitSlop={8} style={styles.step} accessibilityRole="button" accessibilityLabel={`${label} 한 시간 앞으로`}>
        <Text style={styles.stepText}>‹</Text>
      </Pressable>
      <Text style={styles.time}>{time.slice(0, 5)}</Text>
      <Pressable onPress={() => onChange(shiftHour(time, 1))} hitSlop={8} style={styles.step} accessibilityRole="button" accessibilityLabel={`${label} 한 시간 뒤로`}>
        <Text style={styles.stepText}>›</Text>
      </Pressable>
    </View>
  )
}

/** 푸시 알림 설정. 바꾸는 즉시 저장한다 */
export default function NotificationSettings({ visible, onClose }) {
  const insets = useSafeAreaInsets()
  const [settings, setSettings] = useState(null)
  const [failed, setFailed] = useState(false)
  const [blocked, setBlocked] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    fetchNotificationSettings()
      .then(setSettings)
      .catch(() => setFailed(true))
  }, [])

  useEffect(() => {
    if (!visible) return setSettings(null)
    load()
    isPushBlocked().then(setBlocked)
  }, [visible, load])

  const change = (patch) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveNotificationSettings(next).catch(() => {
      showDialog('저장하지 못했어요', '잠시 뒤에 다시 바꿔 주세요')
      load()
    })
  }

  const quiet = Boolean(settings?.quietStart)

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.nav}>
          <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="뒤로">
            <Text style={styles.back}>‹</Text>
          </Pressable>
          <Text style={styles.heading}>알림 설정</Text>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}>
          {blocked && (
            <Pressable onPress={() => Linking.openSettings()} style={styles.blocked} accessibilityRole="button">
              <Text style={styles.blockedText}>휴대폰에서 알림이 꺼져 있어요. 눌러서 켜기</Text>
            </Pressable>
          )}

          {!settings ? (
            <Pressable onPress={failed ? load : undefined}>
              <Text style={styles.message}>{failed ? '불러오지 못했어요. 눌러서 다시 시도' : '불러오는 중…'}</Text>
            </Pressable>
          ) : (
            <>
              <Row label="푸시 알림" note="꺼도 앱 안의 알림 목록에는 쌓여요" value={settings.pushOn} onChange={(pushOn) => change({ pushOn })} />

              <Text style={styles.section}>종류별</Text>
              {TYPES.map(({ key, label, note }) => (
                <Row key={key} label={label} note={note} disabled={!settings.pushOn} value={settings.types[key]} onChange={(on) => change({ types: { ...settings.types, [key]: on } })} />
              ))}

              <Text style={styles.section}>방해 금지</Text>
              <Row label="방해 금지 시간" note="이 시간에는 푸시를 보내지 않아요" value={quiet} onChange={(on) => change(on ? QUIET_DEFAULT : { quietStart: null, quietEnd: null })} />
              {quiet && (
                <>
                  <Hour label="시작" time={settings.quietStart} onChange={(quietStart) => change({ quietStart })} />
                  <Hour label="끝" time={settings.quietEnd} onChange={(quietEnd) => change({ quietEnd })} />
                </>
              )}
            </>
          )}
        </ScrollView>
      </View>
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  back: { fontSize: 30, lineHeight: 32, color: colors.text },
  heading: { fontSize: 18, color: colors.text },
  blocked: { marginHorizontal: 16, marginBottom: 8, padding: 12, borderRadius: 12, backgroundColor: colors.primarySoft },
  blockedText: { fontSize: 13, color: colors.primaryText },
  section: { marginTop: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4, fontSize: 12, color: colors.muted, borderTopWidth: 1, borderTopColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 8 },
  off: { opacity: 0.4 },
  text: { flex: 1, gap: 2 },
  label: { fontSize: 14, color: colors.text },
  note: { fontSize: 11, color: colors.muted },
  step: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.lineSoft },
  stepText: { fontSize: 18, lineHeight: 20, color: colors.text2 },
  time: { width: 52, textAlign: 'center', fontSize: 15, color: colors.text },
  message: { paddingVertical: 40, textAlign: 'center', fontSize: 13, color: colors.muted },
})
