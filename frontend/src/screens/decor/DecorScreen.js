import { useState } from 'react'
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Text } from '../../components/AppText.js'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  BODIES,
  CHARACTER_SLOTS,
  DEFAULT_FLOOR,
  DEFAULT_WALL,
  HAIR_COLORS,
  OUTFIT_COLORS,
  ROOM_SLOTS,
  SKIN_COLORS,
  changeBody,
  fetchWardrobe,
  saveDecor,
} from '../../api/decor.js'
import { PixelCharacter, PixelPet } from '../../components/pixel'
import PixelSprite from '../../components/pixel/PixelSprite.js'
import { DEFAULT_COLORS, isDress } from '../../pixel/palette.js'
import { ROOM_SPRITES, drawableParts } from '../../pixel/sprites.js'
import { colors } from '../../theme/colors.js'
import { todayKST } from '../../utils/dday.js'
import ItemPreview from '../shop/ItemPreview.js'
import ShopScreen from '../shop/ShopScreen.js'
import ColorPickerSheet from './ColorPickerSheet.js'

const TABS = [
  { key: 'character', label: '캐릭터' },
  { key: 'pet', label: '펫' },
  { key: 'room', label: '방' },
]
const COLUMNS = 4
const GAP = 8
const SIDE = 16
const PREVIEW_HEIGHT = 230


const sameDraft = (a, b) => JSON.stringify(a) === JSON.stringify(b)

function Chips({ list, value, onPick }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chips}>
      {list.map((it) => {
        const on = it.key === value
        return (
          <Pressable key={it.key} onPress={() => onPick(it.key)} style={[styles.chip, on && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{it.label}</Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

// 미리 정한 색 + 직접 고른 색(목록에 없으면 따로 하나 보여준다) + 직접 고르기 버튼
function ColorRow({ label, list, value, onPick, onCustom }) {
  const custom = value && !list.some((c) => c.toUpperCase() === String(value).toUpperCase())
  return (
    <View style={styles.colorRow}>
      <Text style={styles.colorLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colorList}>
        {list.map((c) => {
          const on = c.toUpperCase() === String(value).toUpperCase()
          return (
            <Pressable key={c} onPress={() => onPick(c)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`색 ${c}`} accessibilityState={{ selected: on }}>
              <View style={[styles.swatch, { backgroundColor: c }, on && styles.swatchOn]} />
            </Pressable>
          )
        })}
        {custom && <View style={[styles.swatch, { backgroundColor: value }, styles.swatchOn]} accessibilityLabel={`직접 고른 색 ${value}`} />}
        <Pressable onPress={onCustom} hitSlop={4} style={styles.swatchMore} accessibilityRole="button" accessibilityLabel="색 직접 고르기">
          <Text style={styles.swatchMoreText}>+</Text>
        </Pressable>
      </ScrollView>
    </View>
  )
}

function OptionCard({ width, selected, label, preview, art, colors: userColors, body, onPress }) {
  return (
    <Pressable onPress={onPress} style={{ width }} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}>
      <View style={[styles.optionArt, { height: width }, selected && styles.optionOn]}>
        {art ?? (preview ? <ItemPreview preview={preview} size={width - 18} colors={userColors} body={body} /> : <Text style={styles.noneText}>{label}</Text>)}
      </View>
      {(preview || art) && (
        <Text style={[styles.optionName, selected && styles.optionNameOn]} numberOfLines={1}>
          {label}
        </Text>
      )}
    </Pressable>
  )
}

function EmptyOwned({ label, onShop }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>가진 {label} 아이템이 없어요</Text>
      <Pressable onPress={onShop} style={styles.shopButton} accessibilityRole="button">
        <Text style={styles.shopButtonText}>상점에서 살 수 있어요</Text>
      </Pressable>
    </View>
  )
}

/**
 * 꾸미기 화면. 위는 미리보기, 아래는 캐릭터 · 펫 · 방 탭과 가진 아이템 목록.
 * 고른 내용은 미리보기에만 보이다가 '저장'을 누르면 onSave(바뀐 값)로 홈에 반영한다.
 * 저장하지 않고 나가려 하면 한 번 확인한다. 방 가구 배치는 DL-27에서 넣는다.
 */
export default function DecorScreen({ visible, me, pet, room, coins, snacks, onWalletChange, onSave, onClose }) {
  const insets = useSafeAreaInsets()
  const { width: screenWidth } = useWindowDimensions()
  const [tab, setTab] = useState('character')
  const [charSlot, setCharSlot] = useState('body')
  const [roomSlot, setRoomSlot] = useState('wall')
  const [wardrobe, setWardrobe] = useState(null)
  const [failed, setFailed] = useState(false)
  const [initial, setInitial] = useState(null)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [shopTab, setShopTab] = useState(null)
  const [pickerFor, setPickerFor] = useState(null) // 직접 색을 고르는 중인 색 종류 (skinColor 등)

  const load = async () => {
    setFailed(false)
    try {
      setWardrobe(await fetchWardrobe(todayKST()))
    } catch {
      setFailed(true)
    }
  }

  // 열 때마다 지금 모습으로 시작한다
  const onShow = () => {
    const start = {
      parts: { ...me.character.parts },
      colors: { ...DEFAULT_COLORS, ...me.character.colors },
      petAccessory: pet.accessory ?? null,
      wall: room.wall ?? DEFAULT_WALL,
      floor: room.floor ?? DEFAULT_FLOOR,
    }
    setInitial(start)
    setDraft(start)
    setTab('character')
    setCharSlot('body')
    setRoomSlot('wall')
    setWardrobe(null)
    load()
  }

  const dirty = initial && draft && !sameDraft(initial, draft)

  const close = () => {
    if (!dirty) return onClose()
    Alert.alert('저장하지 않고 나갈까요?', '바꾼 꾸미기가 사라져요.', [
      { text: '계속 꾸미기', style: 'cancel' },
      { text: '나가기', style: 'destructive', onPress: onClose },
    ])
  }

  const save = async () => {
    if (!dirty || saving) return
    const changes = {}
    if (!sameDraft(initial.parts, draft.parts) || !sameDraft(initial.colors, draft.colors)) changes.character = { parts: draft.parts, colors: draft.colors }
    if (initial.petAccessory !== draft.petAccessory) changes.petAccessory = draft.petAccessory
    if (initial.wall !== draft.wall) changes.wall = draft.wall
    if (initial.floor !== draft.floor) changes.floor = draft.floor
    setSaving(true)
    try {
      onSave(await saveDecor(changes))
      onClose()
    } catch {
      Alert.alert('저장하지 못했어요', '잠시 후 다시 시도해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  const setPart = (layer, item) => setDraft((d) => ({ ...d, parts: { ...d.parts, [layer]: item } }))
  const setColor = (key, value) => setDraft((d) => ({ ...d, colors: { ...d.colors, [key]: value } }))

  const cardWidth = Math.floor((screenWidth - SIDE * 2 - GAP * (COLUMNS - 1)) / COLUMNS)
  const egg = pet.level <= 1

  // 탭마다 미리보기를 새로 만들면 도트 그림을 다시 그리느라 잠깐 비어 보인다.
  // 그래서 세 미리보기를 모두 띄워 두고 지금 탭 것만 보이게 한다
  const renderPreview = (which) => {
    if (!draft) return null
    if (which === 'character') {
      const shown = drawableParts(draft.parts)
      const hidden = Object.entries(draft.parts).some(([layer, item]) => item && layer !== 'body' && !shown[layer])
      return (
        <>
          <PixelCharacter parts={shown} colors={draft.colors} scale={5} />
          {hidden && <Text style={styles.previewNote}>그림 준비 중인 아이템은 아직 안 보여요</Text>}
        </>
      )
    }
    if (which === 'pet') {
      const acc = wardrobe?.pet.find((it) => it.wear.petAccessory === draft.petAccessory)
      return (
        <>
          <PixelPet pet={pet.kind} level={pet.level} accessory={draft.petAccessory} scale={7} />
          <Text style={styles.previewNote}>{egg ? '알이 깨면 소품을 씌울 수 있어요' : acc ? `${acc.name} (그림 준비 중)` : '소품 없음'}</Text>
        </>
      )
    }
    const name = (slot, value, base) => wardrobe?.room[slot].find((it) => it.wear[slot] === value)?.name ?? base
    return (
      <>
        <PixelSprite cacheKey={`room|${room.background}`} source={ROOM_SPRITES[room.background]} size={184} />
        <Text style={styles.previewNote}>
          벽지 {name('wall', draft.wall, '기본')} · 바닥 {name('floor', draft.floor, '기본')}
        </Text>
      </>
    )
  }

  const renderList = () => {
    if (failed) {
      return (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>가진 아이템을 불러오지 못했어요</Text>
          <Pressable onPress={load} style={styles.shopButton} accessibilityRole="button">
            <Text style={styles.shopButtonText}>다시 불러오기</Text>
          </Pressable>
        </View>
      )
    }
    if (!wardrobe || !draft) {
      return (
        <View style={styles.empty}>
          <ActivityIndicator color={colors.primary} />
        </View>
      )
    }

    if (tab === 'character') {
      const slot = CHARACTER_SLOTS.find((s) => s.key === charSlot)
      const body = draft.parts.body
      const colorRow = slot.color && (
        <ColorRow
          label={{ skinColor: '피부색', hairColor: '머리 색', outfitColor: '옷 색' }[slot.color]}
          list={{ skinColor: SKIN_COLORS, hairColor: HAIR_COLORS, outfitColor: OUTFIT_COLORS }[slot.color]}
          value={draft.colors[slot.color]}
          onPick={(c) => setColor(slot.color, c)}
          onCustom={() => setPickerFor(slot.color)}
        />
      )

      if (slot.key === 'body') {
        const allItems = Object.values(wardrobe.character).flat()
        return (
          <>
            <Chips list={CHARACTER_SLOTS} value={charSlot} onPick={setCharSlot} />
            {colorRow}
            <View style={styles.bodyRow}>
              {BODIES.map((b) => {
                const on = body === b.key
                return (
                  <Pressable
                    key={b.key}
                    onPress={() => !on && setDraft((d) => ({ ...d, parts: changeBody(d.parts, b.key, allItems) }))}
                    style={[styles.bodyButton, on && styles.bodyButtonOn]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                  >
                    <Text style={[styles.bodyText, on && styles.bodyTextOn]}>{b.label}</Text>
                  </Pressable>
                )
              })}
            </View>
          </>
        )
      }

      // 지금 몸에 맞는 아이템만 (몸 구분이 없는 아이템은 누구나)
      const owned = wardrobe.character[slot.key].filter((it) => !it.wear.body || it.wear.body === body)
      const current = draft.parts[slot.layer] ?? null
      return (
        <>
          <Chips list={CHARACTER_SLOTS} value={charSlot} onPick={setCharSlot} />
          {colorRow}
          {slot.key === 'bottom' && isDress(draft.parts.outfit) && <Text style={styles.hint}>원피스를 입으면 하의는 안 보여요</Text>}
          {owned.length === 0 ? (
            <EmptyOwned label={slot.label} onShop={() => setShopTab('character')} />
          ) : (
            <View style={styles.grid}>
              <OptionCard width={cardWidth} label="없음" selected={!current} onPress={() => setPart(slot.layer, null)} />
              {owned.map((it) => (
                <OptionCard
                  key={it.id}
                  width={cardWidth}
                  label={it.name}
                  preview={it.preview}
                  colors={draft.colors}
                  body={body}
                  selected={current === it.wear.item}
                  onPress={() => setPart(slot.layer, it.wear.item)}
                />
              ))}
            </View>
          )}
        </>
      )
    }

    if (tab === 'pet') {
      if (egg) return <View style={styles.empty}><Text style={styles.emptyText}>알일 때는 꾸밀 수 없어요</Text></View>
      if (wardrobe.pet.length === 0) return <EmptyOwned label="펫 소품" onShop={() => setShopTab('pet')} />
      return (
        <View style={[styles.grid, styles.gridTop]}>
          <OptionCard width={cardWidth} label="없음" selected={!draft.petAccessory} onPress={() => setDraft((d) => ({ ...d, petAccessory: null }))} />
          {wardrobe.pet.map((it) => (
            <OptionCard
              key={it.id}
              width={cardWidth}
              label={it.name}
              preview={it.preview}
              selected={draft.petAccessory === it.wear.petAccessory}
              onPress={() => setDraft((d) => ({ ...d, petAccessory: it.wear.petAccessory }))}
            />
          ))}
        </View>
      )
    }

    const slot = ROOM_SLOTS.find((s) => s.key === roomSlot)
    const base = slot.key === 'wall' ? DEFAULT_WALL : DEFAULT_FLOOR
    const owned = wardrobe.room[slot.key]
    return (
      <>
        <Chips list={ROOM_SLOTS} value={roomSlot} onPick={setRoomSlot} />
        <View style={styles.grid}>
          <OptionCard width={cardWidth} label="기본" selected={draft[slot.key] === base} onPress={() => setDraft((d) => ({ ...d, [slot.key]: base }))} />
          {owned.map((it) => (
            <OptionCard
              key={it.id}
              width={cardWidth}
              label={it.name}
              preview={it.preview}
              selected={draft[slot.key] === it.wear[slot.key]}
              onPress={() => setDraft((d) => ({ ...d, [slot.key]: it.wear[slot.key] }))}
            />
          ))}
        </View>
        {owned.length === 0 && (
          <Pressable onPress={() => setShopTab('room')} style={[styles.shopButton, styles.shopInline]} accessibilityRole="button">
            <Text style={styles.shopButtonText}>상점에서 {slot.label} 사러 가기</Text>
          </Pressable>
        )}
      </>
    )
  }

  return (
    <Modal visible={visible} animationType="slide" onShow={onShow} onRequestClose={close}>
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Pressable onPress={close} hitSlop={10} style={styles.headerButton} accessibilityRole="button" accessibilityLabel="뒤로">
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>꾸미기</Text>
          <Pressable onPress={save} disabled={!dirty || saving} hitSlop={10} style={styles.saveButton} accessibilityRole="button" accessibilityLabel="저장">
            {saving ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={[styles.saveText, !dirty && styles.saveOff]}>저장</Text>}
          </Pressable>
        </View>

        <View style={[styles.preview, { height: PREVIEW_HEIGHT }]}>
          {TABS.map((t) => (
            <View key={t.key} style={[styles.previewLayer, t.key !== tab && styles.previewHidden]} pointerEvents="none">
              {renderPreview(t.key)}
            </View>
          ))}
        </View>

        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map((t) => {
            const on = t.key === tab
            return (
              <Pressable key={t.key} onPress={() => setTab(t.key)} style={[styles.tab, on && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <Text style={[styles.tabText, on && styles.tabTextOn]}>{t.label}</Text>
              </Pressable>
            )
          })}
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}>{renderList()}</ScrollView>
      </View>

      <ColorPickerSheet
        visible={pickerFor != null}
        title={{ skinColor: '피부색', hairColor: '머리 색', outfitColor: '옷 색' }[pickerFor] ?? ''}
        value={pickerFor && draft ? draft.colors[pickerFor] : '#FFFFFF'}
        onPick={(c) => {
          setColor(pickerFor, c)
          setPickerFor(null)
        }}
        onClose={() => setPickerFor(null)}
      />
      <ShopScreen
        visible={shopTab != null}
        initialTab={shopTab ?? 'all'}
        coins={coins}
        snacks={snacks}
        onChange={onWalletChange}
        onClose={() => {
          setShopTab(null)
          load() // 상점에서 산 아이템을 바로 고를 수 있게
        }}
      />
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, height: 48 },
  headerButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 30, lineHeight: 32, color: colors.text },
  headerTitle: { fontSize: 16, color: colors.text },
  saveButton: { minWidth: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: 15, color: colors.primaryText },
  saveOff: { color: colors.faint },

  preview: { backgroundColor: colors.primarySoft },
  previewLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 10 },
  previewHidden: { opacity: 0 },
  previewNote: { fontSize: 12, color: colors.text2 },

  tabs: { flexDirection: 'row', paddingHorizontal: SIDE, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.primary },
  tabText: { fontSize: 14, color: colors.muted },
  tabTextOn: { color: colors.primaryText },

  chipsScroll: { flexGrow: 0 },
  chips: { gap: 6, paddingHorizontal: SIDE, paddingVertical: 12 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.lineSoft },
  chipOn: { backgroundColor: colors.primary },
  chipText: { fontSize: 12, color: colors.text2 },
  chipTextOn: { color: colors.white },

  colorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: SIDE, marginBottom: 12 },
  colorLabel: { fontSize: 12, color: colors.muted },
  colorList: { gap: 8, paddingRight: SIDE },
  swatch: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: colors.border },
  swatchMore: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  swatchMoreText: { fontSize: 16, lineHeight: 18, color: colors.muted },
  swatchOn: { borderWidth: 3, borderColor: colors.primary },
  bodyRow: { flexDirection: 'row', gap: 8, paddingHorizontal: SIDE },
  bodyButton: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.lineSoft },
  bodyButtonOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  bodyText: { fontSize: 14, color: colors.text2 },
  bodyTextOn: { color: colors.primaryText },
  hint: { marginHorizontal: SIDE, marginBottom: 10, fontSize: 12, color: colors.primaryText },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingHorizontal: SIDE },
  gridTop: { paddingTop: 14 },
  optionArt: { alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.lineSoft },
  optionOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  noneText: { fontSize: 12, color: colors.muted },
  optionName: { marginTop: 4, fontSize: 11, color: colors.text2, textAlign: 'center' },
  optionNameOn: { color: colors.primaryText },

  empty: { alignItems: 'center', gap: 12, paddingVertical: 36 },
  emptyText: { fontSize: 14, color: colors.muted },
  shopButton: { paddingVertical: 9, paddingHorizontal: 16, borderRadius: 10, backgroundColor: colors.primarySoft },
  shopInline: { alignSelf: 'center', marginTop: 16 },
  shopButtonText: { fontSize: 13, color: colors.primaryText },
})
