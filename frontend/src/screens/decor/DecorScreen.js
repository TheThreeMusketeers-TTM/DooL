import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Modal, PixelRatio, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Text } from '../../components/AppText.js'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  BODY_DEFAULTS,
  BODIES,
  CHARACTER_SLOTS,
  DEFAULT_FLOOR,
  DEFAULT_WALL,
  HAIR_COLORS,
  OUTFIT_COLORS,
  ROOM_SLOTS,
  SKIN_COLORS,
  WALL_COLORS,
  FLOOR_COLORS,
  changeBody,
  wearItemFor,
  fetchWardrobe,
  saveDecor,
} from '../../api/decor.js'
import { hasServer } from '../../api/client.js'
import { fetchHome } from '../../api/home.js'
import LineIcon from '../../components/icons/LineIcon.js'
import { PixelCharacter, PixelPet } from '../../components/pixel'
import { RepaintContext } from '../../components/pixel/repaint.js'
import { DEFAULT_COLORS, isDress } from '../../pixel/palette.js'
import { FURNITURE_SIZE, drawableParts } from '../../pixel/sprites.js'
import { colors } from '../../theme/colors.js'
import { todayKST } from '../../utils/dday.js'
import ItemPreview from '../shop/ItemPreview.js'
import ShopScreen from '../shop/ShopScreen.js'
import { DEFAULT_FLOOR_COLOR, DEFAULT_WALL_COLOR, ROOM_HEIGHT, fitRoom } from '../home/roomLayout.js'
import ColorPickerSheet from './ColorPickerSheet.js'
import { FURNITURE_COLORS, FURNITURE_PAINT, furnitureColor } from '../../pixel/furnitureColors.js'
import { flipFurniture, layerFurniture, moveFurniture, ordered, paintFurnitureItem, placeFurniture, removeFurniture, shiftFurniture } from './furniture.js'
import RoomEditor from './RoomEditor.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const TABS = [
  { key: 'character', label: '캐릭터' },
  { key: 'pet', label: '펫' },
  { key: 'room', label: '방' },
]
const COLUMNS = 4
const GAP = 8
const SIDE = 16
const PREVIEW_HEIGHT = 230
const ROOM_NOTE = 34 // 방 미리보기 아래 안내 글 자리


const sameDraft = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// 화면에서 고치는 값. 홈의 값(서버를 쓰면 방금 받은 값)으로 만든다
const draftOf = ({ character, petAccessory, room }) => ({
  parts: { ...character.parts },
  colors: { ...DEFAULT_COLORS, ...character.colors },
  petAccessory: petAccessory ?? null,
  wall: room.wall ?? DEFAULT_WALL,
  floor: room.floor ?? DEFAULT_FLOOR,
  furniture: ordered(room.furniture ?? []),
  wallColor: room.wallColor ?? DEFAULT_WALL_COLOR,
  floorColor: room.floorColor ?? DEFAULT_FLOOR_COLOR,
})

// 상대가 그 사이에 방을 바꿨는지 볼 때 비교하는 값 (가구는 키 순서에 상관없이)
const roomSignature = ({ wall, floor, wallColor, floorColor, furniture }) =>
  JSON.stringify([wall, floor, wallColor, floorColor, ordered(furniture).map((f) => [f.item, f.x, f.y, f.flipped, f.color ?? null, f.layer ?? null])])

const confirmOverwrite = () =>
  new Promise((resolve) =>
    showDialog('상대가 방을 바꿨어요', '저장하면 내가 고른 내용으로 덮어써요.', [
      { text: '취소', style: 'cancel', onPress: () => resolve(false) },
      { text: '덮어쓰기', onPress: () => resolve(true) },
    ]),
  )

// 저장된 값을 화면 값의 모양으로
const savedDraft = ({ character, ...rest }) => ({
  ...rest,
  ...(character && { parts: character.parts, colors: { ...DEFAULT_COLORS, ...character.colors } }),
  ...(rest.furniture && { furniture: ordered(rest.furniture) }),
})

function HistoryButton({ icon, label, disabled, onPress }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={4} style={styles.historyButton} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}>
      <LineIcon name={icon} size={18} color={disabled ? colors.faint : colors.text} />
    </Pressable>
  )
}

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
export default function DecorScreen({ visible, initialTab = 'character', me, partner, pet, room, coins, snacks, onWalletChange, onSave, onClose }) {
  const insets = useSafeAreaInsets()
  const { width: screenWidth, height: screenHeight } = useWindowDimensions()
  const [pickedFurniture, setPickedFurniture] = useState(null) // 방에서 선택한 가구 item
  const [tab, setTab] = useState('character')
  const [charSlot, setCharSlot] = useState('body')
  const [roomSlot, setRoomSlot] = useState('furniture')
  // 탭·세부 칸을 바꾸면 미리보기 높이가 바뀌고 숨겨 둔 미리보기가 다시 보인다. 그때 Skia가 화면을 누르기 전까지
  // 다시 그리지 않아 비어 보여서, 바뀐 자리가 잡힌 뒤에 도트 캔버스를 모두 다시 그리게 한다 (components/pixel/repaint.js)
  const [repaint, setRepaint] = useState(0)
  useEffect(() => {
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setRepaint((n) => n + 1))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [tab, charSlot, roomSlot])
  const [wardrobe, setWardrobe] = useState(null)
  const [failed, setFailed] = useState(false)
  const [initial, setInitial] = useState(null)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [history, setHistory] = useState([]) // 되돌리기용. 바꾸기 전 모습을 차례로 쌓는다
  const [undone, setUndone] = useState([]) // 다시 실행용. 되돌린 모습을 차례로 쌓는다
  const [shopTab, setShopTab] = useState(null)
  const [pickerFor, setPickerFor] = useState(null) // 직접 색을 고르는 중인 색 종류 (skinColor 등)

  const [stateFailed, setStateFailed] = useState(false)
  const opened = useRef(0) // 다시 연 뒤에 도착한 옛 응답은 버린다
  const saveBusy = useRef(false)

  const loadState = async () => {
    const open = opened.current
    setStateFailed(false)
    try {
      const server = await fetchHome()
      if (open !== opened.current) return
      const start = draftOf(
        server ? { character: server.me.character, petAccessory: server.petAccessory, room: server.room } : { character: me.character, petAccessory: pet.accessory, room },
      )
      setInitial(start)
      setDraft(start)
    } catch {
      if (open === opened.current) setStateFailed(true)
    }
  }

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
    opened.current += 1
    setInitial(null)
    setDraft(null)
    setHistory([])
    setUndone([])
    setTab(initialTab)
    setCharSlot('body')
    setRoomSlot('furniture')
    setPickedFurniture(null)
    setWardrobe(null)
    load()
    loadState()
  }

  const dirty = initial && draft && !sameDraft(initial, draft)

  const close = () => {
    if (!dirty) return onClose()
    showDialog('저장하지 않고 나갈까요?', '바꾼 꾸미기가 사라져요.', [
      { text: '계속 꾸미기', style: 'cancel' },
      { text: '나가기', style: 'destructive', onPress: onClose },
    ])
  }

  const save = async () => {
    if (!dirty || saveBusy.current) return
    const changes = {}
    if (!sameDraft(initial.parts, draft.parts) || !sameDraft(initial.colors, draft.colors)) changes.character = { parts: draft.parts, colors: draft.colors }
    if (initial.petAccessory !== draft.petAccessory) changes.petAccessory = draft.petAccessory
    if (initial.wall !== draft.wall) changes.wall = draft.wall
    if (initial.floor !== draft.floor) changes.floor = draft.floor
    if (!sameDraft(initial.furniture, draft.furniture)) changes.furniture = draft.furniture
    if (initial.wallColor !== draft.wallColor) changes.wallColor = draft.wallColor
    if (initial.floorColor !== draft.floorColor) changes.floorColor = draft.floorColor
    saveBusy.current = true
    setSaving(true)
    let partly = false
    try {
      const roomChanged = ['wall', 'floor', 'wallColor', 'floorColor', 'furniture'].some((key) => key in changes)
      if (hasServer && roomChanged) {
        const now = await fetchHome()
        if (roomSignature(now.room) !== roomSignature(initial) && !(await confirmOverwrite())) return
      }
      await saveDecor(changes, (saved) => {
        partly = true
        onSave(saved)
        // 중간에 실패하면 저장된 것은 다시 보내지 않는다
        setInitial((cur) => ({ ...cur, ...savedDraft(saved) }))
        setDraft((cur) => ({ ...cur, ...savedDraft(saved) }))
      })
      onClose()
    } catch (e) {
      const reason = e.code === 'NETWORK' ? '서버에 연결하지 못했어요.' : e.code === 'ITEM_NOT_AVAILABLE' ? '가지고 있지 않은 아이템이 있어요.' : '잠시 후 다시 시도해 주세요.'
      showDialog(partly ? '일부만 저장했어요' : '저장하지 못했어요', reason)
    } finally {
      saveBusy.current = false
      setSaving(false)
    }
  }

  const edit = (change) => {
    const next = change(draft)
    if (sameDraft(draft, next)) return
    setHistory((past) => [...past, draft])
    setUndone([]) // 새로 바꾸면 다시 실행할 것은 없어진다
    setDraft(next)
  }
  const restore = (target) => {
    const changed = (...keys) => keys.some((key) => !sameDraft(target[key], draft[key]))
    // 다른 탭에서 바꾼 것이면 무엇이 달라졌는지 보이게 그 탭으로 간다
    if (changed('furniture', 'wall', 'floor', 'wallColor', 'floorColor')) setTab('room')
    else if (changed('petAccessory')) setTab('pet')
    else setTab('character')
    if (!target.furniture.some((f) => f.item === pickedFurniture)) setPickedFurniture(null)
    setDraft(target)
  }
  const undo = () => {
    if (!history.length) return
    setUndone([...undone, draft])
    setHistory(history.slice(0, -1))
    restore(history[history.length - 1])
  }
  const redo = () => {
    if (!undone.length) return
    setHistory([...history, draft])
    setUndone(undone.slice(0, -1))
    restore(undone[undone.length - 1])
  }

  const setPart = (layer, item) => edit((d) => ({ ...d, parts: { ...d.parts, [layer]: item } }))
  // 벽·바닥 색은 방 값, 나머지(피부·머리·옷)는 캐릭터 색
  const ROOM_COLOR_KEYS = ['wallColor', 'floorColor']
  // furnitureColor는 방에서 선택한 가구의 색
  const setColor = (key, value) =>
    edit((d) => {
      if (key === 'furnitureColor') return { ...d, furniture: paintFurnitureItem(d.furniture, pickedFurniture, value, FURNITURE_PAINT[pickedFurniture]?.base) }
      if (ROOM_COLOR_KEYS.includes(key)) return { ...d, [key]: value }
      return { ...d, colors: { ...d.colors, [key]: value } }
    })
  const pickedPlaced = draft?.furniture.find((f) => f.item === pickedFurniture)
  const colorOf = (key) => {
    if (key === 'furnitureColor') return furnitureColor(pickedFurniture, pickedPlaced?.color) ?? '#FFFFFF'
    return ROOM_COLOR_KEYS.includes(key) ? draft[key] : draft.colors[key]
  }

  // 방 탭은 가구를 끌 수 있게 미리보기를 크게 쓴다 (도트 하나가 실제 화면 픽셀 정수 개가 되는 배율)
  const roomScale = fitRoom(screenWidth - SIDE * 2, screenHeight * 0.48 - ROOM_NOTE, PixelRatio.get()).scale || 1
  const previewHeight = tab === 'room' ? Math.ceil(ROOM_HEIGHT * roomScale) + ROOM_NOTE : PREVIEW_HEIGHT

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
          <Text style={styles.previewNote}>{egg ? '알이 깨면 소품을 씌울 수 있어요' : acc ? acc.name : '소품 없음'}</Text>
        </>
      )
    }
    const name = (slot, value, base) => wardrobe?.room[slot].find((it) => it.wear[slot] === value)?.name ?? base
    const setFurniture = (fn) => edit((d) => ({ ...d, furniture: fn(d.furniture) }))
    return (
      <>
        <RoomEditor
          background={room.background}
          wall={draft.wall}
          floor={draft.floor}
          wallColor={draft.wallColor}
          floorColor={draft.floorColor}
          furniture={draft.furniture}
          me={{ ...me, character: { parts: draft.parts, colors: draft.colors } }}
          partner={partner}
          pet={{ ...pet, accessory: draft.petAccessory }}
          scale={roomScale}
          selected={pickedFurniture}
          onSelect={setPickedFurniture}
          onMove={(item, x, y, w, h) => {
            const cur = draft.furniture.find((f) => f.item === item)
            const next = moveFurniture(draft.furniture, item, x, y, w, h)
            const moved = next.find((f) => f.item === item)
            if (!cur || (cur.x === moved.x && cur.y === moved.y)) return false
            edit((d) => ({ ...d, furniture: next }))
            return true
          }}
          onFlip={(item) => setFurniture((list) => flipFurniture(list, item))}
          onShift={(item, step) => setFurniture((list) => shiftFurniture(list, item, step))}
          onLayer={(item, layer) => setFurniture((list) => layerFurniture(list, item, layer))}
          onRemove={(item) => {
            setFurniture((list) => removeFurniture(list, item))
            setPickedFurniture(null)
          }}
        />
        <Text style={styles.previewNote}>
          {roomSlot === 'furniture' ? '가구를 끌어서 옮기고, 누르면 메뉴가 떠요' : `벽지 ${name('wall', draft.wall, '기본')} · 바닥 ${name('floor', draft.floor, '기본')}`}
        </Text>
      </>
    )
  }

  const renderList = () => {
    if (failed || stateFailed) {
      return (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>가진 아이템을 불러오지 못했어요</Text>
          <Pressable
            onPress={() => {
              load()
              if (!draft) loadState()
            }}
            style={styles.shopButton}
            accessibilityRole="button"
          >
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
                    onPress={() => !on && edit((d) => ({ ...d, parts: changeBody(d.parts, b.key, allItems) }))}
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

      // 지금 몸에 맞는 아이템만 (몸 구분이 없는 아이템은 누구나, 몸마다 그림이 있는 옷은 그 몸의 그림으로)
      const owned = wardrobe.character[slot.key].filter((it) => wearItemFor(it.wear, body))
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
              {/* 기본 옷이 있는 칸은 서버가 빈 자리를 다시 채워서 비워 둘 수 없다 */}
              {!BODY_DEFAULTS[body][slot.layer] && <OptionCard width={cardWidth} label="없음" selected={!current} onPress={() => setPart(slot.layer, null)} />}
              {owned.map((it) => (
                <OptionCard
                  key={it.id}
                  width={cardWidth}
                  label={it.name}
                  preview={it.preview}
                  colors={draft.colors}
                  body={body}
                  selected={current === wearItemFor(it.wear, body)}
                  onPress={() => setPart(slot.layer, wearItemFor(it.wear, body))}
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
          <OptionCard width={cardWidth} label="없음" selected={!draft.petAccessory} onPress={() => edit((d) => ({ ...d, petAccessory: null }))} />
          {wardrobe.pet.map((it) => (
            <OptionCard
              key={it.id}
              width={cardWidth}
              label={it.name}
              preview={it.preview}
              selected={draft.petAccessory === it.wear.petAccessory}
              onPress={() => edit((d) => ({ ...d, petAccessory: it.wear.petAccessory }))}
            />
          ))}
        </View>
      )
    }

    const slot = ROOM_SLOTS.find((s) => s.key === roomSlot)
    const owned = wardrobe.room[slot.key]

    if (slot.key === 'furniture') {
      // 놓인 가구는 선택만 하고, 안 놓인 가구는 방 가운데에 놓는다
      const pick = (item) => {
        if (!draft.furniture.some((f) => f.item === item)) {
          const [w, h] = FURNITURE_SIZE[item] ?? [16, 16]
          edit((d) => ({ ...d, furniture: placeFurniture(d.furniture, item, w, h) }))
        }
        setPickedFurniture(item)
      }
      return (
        <>
          <Chips list={ROOM_SLOTS} value={roomSlot} onPick={setRoomSlot} />
          {pickedPlaced && FURNITURE_PAINT[pickedPlaced.item] ? (
            <ColorRow
              label={`${FURNITURE_PAINT[pickedPlaced.item].part} 색`}
              list={[FURNITURE_PAINT[pickedPlaced.item].base, ...FURNITURE_COLORS.filter((c) => c !== FURNITURE_PAINT[pickedPlaced.item].base)]}
              value={colorOf('furnitureColor')}
              onPick={(c) => setColor('furnitureColor', c)}
              onCustom={() => setPickerFor('furnitureColor')}
            />
          ) : (
            <Text style={styles.hint}>{pickedPlaced ? '이 가구는 색을 바꿀 수 없어요' : '방에서 가구를 누르면 색도 바꿀 수 있어요'}</Text>
          )}
          {owned.length === 0 ? (
            <EmptyOwned label="가구" onShop={() => setShopTab('room')} />
          ) : (
            <View style={styles.grid}>
              {owned.map((it) => (
                <OptionCard
                  key={it.id}
                  width={cardWidth}
                  label={it.name}
                  preview={it.preview}
                  selected={draft.furniture.some((f) => f.item === it.wear.furniture)}
                  onPress={() => pick(it.wear.furniture)}
                />
              ))}
            </View>
          )}
        </>
      )
    }

    const base = slot.key === 'wall' ? DEFAULT_WALL : DEFAULT_FLOOR
    const colorKey = slot.key === 'wall' ? 'wallColor' : 'floorColor'
    return (
      <>
        <Chips list={ROOM_SLOTS} value={roomSlot} onPick={setRoomSlot} />
        <ColorRow
          label={slot.key === 'wall' ? '벽 색' : '바닥 색'}
          list={slot.key === 'wall' ? WALL_COLORS : FLOOR_COLORS}
          value={draft[colorKey]}
          onPick={(c) => setColor(colorKey, c)}
          onCustom={() => setPickerFor(colorKey)}
        />
        <View style={styles.grid}>
          <OptionCard width={cardWidth} label="기본" preview={{ type: slot.key, item: base }} selected={draft[slot.key] === base} onPress={() => edit((d) => ({ ...d, [slot.key]: base }))} />
          {owned.map((it) => (
            <OptionCard
              key={it.id}
              width={cardWidth}
              label={it.name}
              preview={it.preview}
              selected={draft[slot.key] === it.wear[slot.key]}
              onPress={() => edit((d) => ({ ...d, [slot.key]: it.wear[slot.key] }))}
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
      <RepaintContext.Provider value={repaint}>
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

          <View style={[styles.preview, { height: previewHeight }]}>
            {TABS.map((t) => (
              <View key={t.key} style={[styles.previewLayer, t.key !== tab && styles.previewHidden]} pointerEvents={t.key === tab ? 'box-none' : 'none'}>
                {renderPreview(t.key)}
              </View>
            ))}
            <View style={styles.historyRow} pointerEvents="box-none">
              <HistoryButton icon="undo" label="되돌리기" disabled={!history.length || saving} onPress={undo} />
              <HistoryButton icon="redo" label="다시 실행" disabled={!undone.length || saving} onPress={redo} />
            </View>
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
          title={{ skinColor: '피부색', hairColor: '머리 색', outfitColor: '옷 색', wallColor: '벽 색', floorColor: '바닥 색', furnitureColor: '가구 색' }[pickerFor] ?? ''}
          value={pickerFor && draft ? colorOf(pickerFor) : '#FFFFFF'}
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
          onDecorate={(target) => {
            setShopTab(null)
            setTab(target)
            load()
          }}
        />
      </RepaintContext.Provider>
      <DialogHost />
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

  preview: { overflow: 'hidden', backgroundColor: colors.primarySoft },
  previewLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 10 },
  previewHidden: { opacity: 0 },
  previewNote: { fontSize: 12, color: colors.text2 },
  historyRow: { position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', gap: 6 },
  historyButton: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },

  tabs: { flexDirection: 'row', paddingHorizontal: SIDE, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.primary },
  tabText: { fontSize: 14, color: colors.muted },
  tabTextOn: { color: colors.primaryText },

  chipsScroll: { flexGrow: 0, flexShrink: 0 },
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
