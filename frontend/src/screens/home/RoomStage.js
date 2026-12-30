import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, PixelRatio, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { FilterMode, Group, Image, MipmapMode, Rect } from '@shopify/react-native-skia'
import { PixelCharacter, PixelPet } from '../../components/pixel'
import { RepaintingCanvas } from '../../components/pixel/repaint.js'
import { FLAT_FURNITURE, FURNITURE_SIZE, FURNITURE_SPRITES, drawableParts } from '../../pixel/sprites.js'
import { paintFurniture } from '../../pixel/furnitureColors.js'
import { usePixelImage } from '../../pixel/useComposedImage.js'
import LineIcon from '../../components/icons/LineIcon.js'
import { colors } from '../../theme/colors.js'
import { MAX_LEVEL, expRatio, isGrown } from '../../utils/petGrowth.js'
import CircleMenu from './CircleMenu.js'
import { CookieBite, FloatingHearts, PetBubble, usePetMotion } from './PetEffects.js'
import { COMPANION_SPOTS, ROOM_SPOTS, sceneLayout, shadowRects, splitFurniture } from './roomLayout.js'
import { useRoomImage } from './useRoomImage.js'

const NEAREST = { filter: FilterMode.Nearest, mipmap: MipmapMode.None }
const SHADOW_COLOR = 'rgba(80, 60, 70, 0.16)'

// 가구 하나. 좌우 뒤집기는 그림 가운데를 기준으로 뒤집는다. color가 있으면 칠할 수 있는 부분을 그 색으로 바꾼다
function Furniture({ item, x, y, flipped, color, scale }) {
  const source = FURNITURE_SPRITES[item]
  const image = usePixelImage(`furniture|${item}|${color ?? ''}`, source ? [source] : [], ([art]) => paintFurniture(art, item, color))
  if (!image) return null

  const w = image.width() * scale
  const h = image.height() * scale
  const left = x * scale
  const top = y * scale
  const transform = flipped ? [{ translateX: left + w }, { scaleX: -1 }, { translateX: -left }] : undefined

  return (
    <Group transform={transform}>
      <Image image={image} x={left} y={top} width={w} height={h} fit="fill" sampling={NEAREST} />
    </Group>
  )
}

// 캐릭터보다 앞·뒤에 그릴 가구
const furnitureHeight = (item) => FURNITURE_SIZE[item]?.[1] ?? 0
const splitRoomFurniture = (room) => splitFurniture(room.furniture ?? [], furnitureHeight, FLAT_FURNITURE)

// 방 배경 · 캐릭터 뒤 가구 · 그림자 (한 캔버스에 그린다)
function RoomCanvas({ room, layout, extraSpots }) {
  const { scale, cols, rows, artX, artY } = layout
  const background = useRoomImage(room, layout)

  // 가구·그림자 좌표는 방 그림 기준이라 방 그림이 놓인 자리만큼 옮겨서 그린다
  return (
    <RepaintingCanvas style={{ width: cols * scale, height: rows * scale }}>
      {background && (
        <Image image={background} x={0} y={0} width={cols * scale} height={rows * scale} fit="fill" sampling={NEAREST} />
      )}
      <Group transform={[{ translateX: artX * scale }, { translateY: artY * scale }]}>
        {splitRoomFurniture(room).back.map((f, i) => (
          <Furniture key={`${f.item}-${i}`} {...f} scale={scale} />
        ))}
        {[...Object.values(ROOM_SPOTS), ...extraSpots].flatMap((spot, i) =>
          shadowRects(spot.shadow).map((r, j) => (
            <Rect key={`${i}-${j}`} x={r.x * scale} y={r.y * scale} width={r.w * scale} height={r.h * scale} color={SHADOW_COLOR} />
          )),
        )}
      </Group>
    </RepaintingCanvas>
  )
}

// 캐릭터보다 앞에 놓은 가구. 캐릭터·펫 위에 겹쳐 그리고, 누르기는 아래(캐릭터·펫)로 넘긴다
function FrontFurniture({ room, layout }) {
  const { scale, cols, rows, artX, artY } = layout
  return (
    <View style={[styles.abs, { left: layout.left, top: layout.top }]} pointerEvents="none">
      <RepaintingCanvas style={{ width: cols * scale, height: rows * scale }}>
        <Group transform={[{ translateX: artX * scale }, { translateY: artY * scale }]}>
          {splitRoomFurniture(room).front.map((f, i) => (
            <Furniture key={`${f.item}-${i}`} {...f} scale={scale} />
          ))}
        </Group>
      </RepaintingCanvas>
    </View>
  )
}

function NameTag({ text, variant }) {
  return (
    <View style={[styles.tag, styles[variant]]}>
      <Text style={[styles.tagText, styles[`${variant}Text`]]}>{text}</Text>
    </View>
  )
}

const PET_SIZE = 20
const EGG_SCALE = 1.6

const EXP_MS = 420

// 알이거나 아직 이름을 짓지 않았으면 '알'로 보여준다
const petLabel = (pet) => (pet.level <= 1 || !pet.name ? '알' : pet.name)

// 펫 이름 · 레벨 · 경험치 바. 경험치가 오르면 바가 차오르고, 레벨이 오르면 끝까지 찬 뒤 다시 시작한다.
function PetLevelTag({ pet, onRename }) {
  const grown = isGrown(pet.level)
  const ratio = expRatio(pet)
  const fill = useRef(new Animated.Value(ratio)).current
  const shownLevel = useRef(pet.level)

  useEffect(() => {
    const leveledUp = pet.level > shownLevel.current
    shownLevel.current = pet.level
    const to = (value) => Animated.timing(fill, { toValue: value, duration: EXP_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false })
    const anim = leveledUp && !grown ? Animated.sequence([to(1), Animated.timing(fill, { toValue: 0, duration: 0, useNativeDriver: false }), to(ratio)]) : to(ratio)
    anim.start()
    return () => anim.stop()
  }, [fill, pet.level, ratio, grown])

  return (
    <View style={[styles.tag, styles.pet, styles.petLevel]}>
      <Text style={[styles.tagText, styles.petText]}>{petLabel(pet)}</Text>
      {pet.level > 1 && (
        <Pressable onPress={onRename} hitSlop={10} accessibilityRole="button" accessibilityLabel="펫 이름 바꾸기">
          <LineIcon name="edit" size={12} color={colors.text2} />
        </Pressable>
      )}
      <Text style={styles.level}>Lv.{pet.level}</Text>
      {grown ? (
        <Text style={styles.grown}>다 컸어요!</Text>
      ) : (
        <View style={styles.exp}>
          <Animated.View style={[styles.expFill, { width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>
      )}
    </View>
  )
}

// 홈의 방 장면. 영역을 꽉 채우도록 방을 그리고, 두 사람의 캐릭터와 펫을 배치한다.
// 내 캐릭터나 펫을 누르면 동그라미 버튼이 뜨고(한 번에 한쪽만), 다른 곳을 누르면 닫힌다.
// children(상단 정보, 하단 미션 등)은 장면 위에 겹쳐 그린다.
// petEvent: 마지막으로 일어난 펫 돌보기 일 { type: 'pat'|'snack'|'levelUp'|'message', id, text? }. id가 바뀔 때마다 연출을 한 번 보여준다.
export default function RoomStage({ home, petEvent, onStudy, onPetPat, onPetSnack, onPetRename, onPetAdopt, children }) {
  const [area, setArea] = useState({ width: 0, height: 0 })
  const [selected, setSelected] = useState(null) // null | 'me' | 'pet'
  const layout = sceneLayout(area.width, area.height, PixelRatio.get())
  const petMotion = usePetMotion(petEvent)

  // 레벨이 오르면 버튼을 닫고 펫이 자라는 모습을 보여준다
  useEffect(() => {
    if (petEvent?.type === 'levelUp') setSelected(null)
  }, [petEvent])

  // 방 그림 좌표(x, y) → 영역 안의 dp 위치
  const at = (x, y) =>
    layout && {
      left: layout.left + (layout.artX + x) * layout.scale,
      top: layout.top + (layout.artY + y) * layout.scale,
    }
  // 이름표는 가운데 정렬이라 넓은 상자 안에 넣고 상자 가운데를 좌표에 맞춘다
  const labelAt = (spot) => {
    const p = at(spot.label.x, spot.label.y)
    return { left: p.left - LABEL_BOX / 2, top: p.top, width: LABEL_BOX }
  }
  // 동그라미 버튼은 아래쪽 가운데를 좌표에 맞춘다
  const menuAt = (spot) => {
    const p = at(spot.menu.x, spot.menu.y)
    return { left: p.left - MENU_BOX / 2, bottom: area.height - p.top, width: MENU_BOX }
  }

  const close = () => setSelected(null)
  const toggle = (who) => setSelected((cur) => (cur === who ? null : who))
  const run = (action) => () => {
    close()
    action?.()
  }

  const petOpen = selected === 'pet'
  const pet = home.pet
  const companions = pet.companions ?? []
  const spots = COMPANION_SPOTS.slice(0, companions.length)
  // 연출 기준점: 펫 머리 위 가운데
  const petHead = layout && at(ROOM_SPOTS.pet.x + PET_SIZE / 2 - 1, ROOM_SPOTS.pet.y + 4)
  // 말풍선은 동그라미 버튼이 떠 있으면 그 위로 올린다
  const bubbleLift = petOpen && layout ? (ROOM_SPOTS.pet.y + 4 - ROOM_SPOTS.pet.menu.y) * layout.scale + MENU_HEIGHT : 8

  return (
    <Pressable style={styles.area} onLayout={(e) => setArea(e.nativeEvent.layout)} onPress={close} accessible={false}>
      {layout && (
        <>
          <View style={[styles.abs, { left: layout.left, top: layout.top }]}>
            <RoomCanvas room={home.room} layout={layout} extraSpots={spots} />
          </View>

          <Pressable
            onPress={() => toggle('me')}
            style={[styles.abs, at(ROOM_SPOTS.me.x, ROOM_SPOTS.me.y)]}
            accessibilityRole="button"
            accessibilityLabel={`내 캐릭터 ${home.me.name}`}
            accessibilityState={{ expanded: selected === 'me' }}
          >
            <PixelCharacter parts={drawableParts(home.me.character.parts)} colors={home.me.character.colors} scale={layout.scale} />
          </Pressable>
          {/* 상대방 캐릭터는 눌러도 버튼을 띄우지 않는다 (눌리면 열린 버튼만 닫힌다) */}
          <PixelCharacter
            parts={drawableParts(home.partner.character.parts)}
            colors={home.partner.character.colors}
            scale={layout.scale}
            style={[styles.abs, at(ROOM_SPOTS.partner.x, ROOM_SPOTS.partner.y)]}
          />
          <Pressable
            onPress={() => toggle('pet')}
            style={[styles.abs, at(ROOM_SPOTS.pet.x, ROOM_SPOTS.pet.y)]}
            accessibilityRole="button"
            accessibilityLabel={`펫 ${petLabel(pet)}, Lv.${pet.level}`}
            accessibilityState={{ expanded: petOpen }}
          >
            <Animated.View style={[styles.petMotion, petMotion]}>
              <PixelPet pet={pet.kind} level={pet.level} accessory={pet.accessory} scale={layout.scale} />
            </Animated.View>
          </Pressable>
          {spots.map((spot, i) => (
            <View key={companions[i].id} style={[styles.abs, at(spot.x, spot.y)]} pointerEvents="none">
              <PixelPet pet={companions[i].kind} level={MAX_LEVEL} accessory={companions[i].accessory} scale={layout.scale} />
            </View>
          ))}
          <FrontFurniture room={home.room} layout={layout} />

          {spots.map((spot, i) => (
            <View key={companions[i].id} style={[styles.abs, styles.labelBox, labelAt(spot)]} pointerEvents="none">
              <NameTag text={companions[i].name ?? '펫'} variant="pet" />
            </View>
          ))}

          <View style={[styles.abs, styles.labelBox, labelAt(ROOM_SPOTS.me)]} pointerEvents="none">
            <NameTag text={`${home.me.name} · 나`} variant="me" />
          </View>
          <View style={[styles.abs, styles.labelBox, labelAt(ROOM_SPOTS.partner)]} pointerEvents="none">
            <NameTag text={home.partner.name} variant="partner" />
          </View>
          <View style={[styles.abs, styles.labelBox, labelAt(petOpen ? { label: ROOM_SPOTS.pet.openLabel } : ROOM_SPOTS.pet)]} pointerEvents={petOpen ? 'box-none' : 'none'}>
            {petOpen ? <PetLevelTag pet={pet} onRename={onPetRename} /> : <NameTag text={petLabel(pet)} variant="pet" />}
          </View>

          {selected === 'me' && (
            <View style={[styles.abs, styles.labelBox, menuAt(ROOM_SPOTS.me)]} pointerEvents="box-none">
              <CircleMenu items={[{ key: 'study', label: '공부방', icon: 'study', onPress: run(onStudy) }]} />
            </View>
          )}
          {petOpen && (
            <View style={[styles.abs, styles.labelBox, menuAt(ROOM_SPOTS.pet)]} pointerEvents="box-none">
              <CircleMenu
                items={[
                  // 펫 버튼은 눌러도 닫지 않는다 (경험치 바가 차는 걸 보고 이어서 누를 수 있게)
                  {
                    key: 'pat',
                    label: pet.level <= 1 ? '따뜻하게' : '쓰다듬기',
                    icon: 'heart',
                    iconWidth: 26,
                    count: pet.strokesLeft ?? 0,
                    countLabel: '오늘 남은 횟수',
                    onPress: onPetPat,
                  },
                  // 알은 간식을 먹지 못한다. 깨어난 뒤부터 간식 버튼이 생긴다
                  pet.level > 1 && { key: 'snack', label: '간식', icon: 'cookie', count: pet.snacks ?? 0, onPress: onPetSnack },
                  isGrown(pet.level) && {
                    key: 'adopt',
                    label: '새 알',
                    art: (
                      // 알 그림은 20칸 중 아래쪽에 치우쳐 있어 동그라미 가운데로 옮긴다
                      <View style={styles.eggIcon}>
                        <PixelPet pet={pet.kind} level={1} scale={EGG_SCALE} />
                      </View>
                    ),
                    onPress: run(onPetAdopt),
                  },
                ].filter(Boolean)}
              />
            </View>
          )}

          {petEvent && (
            <View style={[styles.abs, petHead]} pointerEvents="none">
              {petEvent.type === 'pat' && <FloatingHearts key={petEvent.id} />}
              {petEvent.type === 'snack' && <CookieBite key={petEvent.id} />}
              {!!petEvent.text && <PetBubble key={petEvent.id} text={petEvent.text} lift={petEvent.type === 'levelUp' ? 8 : bubbleLift} />}
            </View>
          )}
        </>
      )}
      {children}
    </Pressable>
  )
}

const LABEL_BOX = 120
const MENU_BOX = 160
const MENU_HEIGHT = 72 // 동그라미 버튼(글자 + 동그라미)의 대략 높이(dp)

const styles = StyleSheet.create({
  area: { flex: 1, overflow: 'hidden', backgroundColor: colors.white },
  abs: { position: 'absolute' },
  labelBox: { alignItems: 'center' },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  tagText: { fontSize: 11 },
  me: { backgroundColor: '#FDE8EE' },
  meText: { color: '#C2557A' },
  partner: { backgroundColor: '#E7F0FB' },
  partnerText: { color: '#3F6FB0' },
  pet: {
    backgroundColor: 'rgba(255,255,255,0.94)',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  petText: { color: colors.text },
  petLevel: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  level: { fontSize: 10, color: colors.primaryText },
  exp: { width: 36, height: 5, borderRadius: 999, overflow: 'hidden', backgroundColor: colors.primaryLine },
  expFill: { height: '100%', backgroundColor: colors.primary },
  grown: { fontSize: 10, color: colors.heart },
  petMotion: { transformOrigin: 'bottom' },
  eggIcon: { transform: [{ translateX: EGG_SCALE }, { translateY: -3 * EGG_SCALE }] },
  petSprite: { alignItems: 'center', justifyContent: 'flex-end' },
})
