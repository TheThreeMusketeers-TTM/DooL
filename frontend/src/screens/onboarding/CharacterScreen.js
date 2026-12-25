import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { BODY_DEFAULTS, HAIR_COLORS, SKIN_COLORS, saveDecor } from '../../api/decor.js'
import { Text, TextInput } from '../../components/AppText.js'
import { PixelCharacter } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { useHardwareBack } from '../../utils/useHardwareBack.js'
import AuthButton from '../auth/AuthButton.js'
import AuthLayout from '../auth/AuthLayout.js'
import { authErrorMessage } from '../auth/authMessages.js'

// 캐릭터 만들기 (온보딩 1/3). 크기와 간격은 디자인 "완전 최종 · 캐릭터 만들기"(390×844) 값이다.

const NICKNAME_MAX = 8 // 서버와 같다

const GENDERS = [
  { key: 'FEMALE', label: '여자' },
  { key: 'MALE', label: '남자' },
]
// 처음부터 가진 머리만 고를 수 있다 (백엔드 BaseItems). 나머지는 상점에서 산다
const HAIRS = [
  { key: 'BOB', label: '단발머리' },
  { key: 'SHORT', label: '짧은 머리' },
]
// 꾸미기 화면의 색 목록에서 디자인과 가까운 3개씩. 목록에 있는 색이어야 꾸미기에서 고른 색으로 표시된다
const HAIR_CHOICES = [
  { color: HAIR_COLORS[2], label: '갈색' },
  { color: HAIR_COLORS[0], label: '검정' },
  { color: HAIR_COLORS[6], label: '붉은색' },
]
const SKIN_CHOICES = [
  { color: SKIN_COLORS[1], label: '밝은 피부' },
  { color: SKIN_COLORS[2], label: '중간 피부' },
  { color: SKIN_COLORS[3], label: '어두운 피부' },
]

// 미리보기: 그림에서 칠해진 부분(도트 좌표)만 자리로 잡아 발을 바닥에 맞춘다
const SCALE = 4
const BOUNDS = { x: 3, y: 5, w: 19, h: 27 }

function Pills({ label, options, value, onChange, style }) {
  return (
    <View style={style}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.pills}>
        {options.map(({ key, label: text }) => {
          const on = key === value
          return (
            <Pressable key={key} onPress={() => onChange(key)} style={[styles.pill, on && styles.pillOn]} accessibilityRole="button" accessibilityLabel={`${label} ${text}`} accessibilityState={{ selected: on }}>
              <Text style={[styles.pillText, on && styles.pillTextOn]}>{text}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

function Swatches({ label, options, value, onChange }) {
  return (
    <View style={styles.swatchGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.swatches}>
        {options.map(({ color, label: name }) => {
          const on = color === value
          return (
            <Pressable key={color} onPress={() => onChange(color)} style={[styles.swatch, on && styles.swatchOn]} accessibilityRole="button" accessibilityLabel={`${label} ${name}`} accessibilityState={{ selected: on }}>
              <View style={[styles.swatchColor, { backgroundColor: color }]} />
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/**
 * @param {() => void} props.onBack 로그인 화면으로 (로그아웃은 부르는 쪽에서 한다)
 * @param {object|null} props.initial 처음에 보여 줄 선택. onDone으로 받은 값을 그대로 넘긴다
 * @param {(made: object) => void} props.onDone 저장 성공. 고른 값과 그 모습(look: { parts, colors })을 돌려준다
 */
export default function CharacterScreen({ initial, onBack, onDone }) {
  const [body, setBody] = useState(initial?.body ?? 'FEMALE')
  const [pickedHair, setPickedHair] = useState(initial?.pickedHair ?? null) // 직접 고른 머리. 없으면 성별의 기본 머리
  const [hairColor, setHairColor] = useState(initial?.hairColor ?? HAIR_CHOICES[0].color)
  const [skinColor, setSkinColor] = useState(initial?.skinColor ?? SKIN_CHOICES[0].color)
  const [nickname, setNickname] = useState(initial?.nickname ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const hair = pickedHair ?? BODY_DEFAULTS[body].hair
  const parts = { ...BODY_DEFAULTS[body], body, hair }
  const look = { skinColor, hairColor }
  const trimmed = nickname.trim()

  // 저장하는 중에 나가면 저장이 끝난 뒤 화면이 엉뚱하게 넘어가서, 그동안은 뒤로 가지 않는다
  const back = () => !saving && onBack()
  useHardwareBack(back)

  const submit = async () => {
    if (!trimmed || saving) return
    setSaving(true)
    setError(null)
    try {
      await saveDecor({ character: { nickname: trimmed, parts, colors: look } }, () => {})
      onDone({ body, pickedHair, hairColor, skinColor, nickname: trimmed, look: { parts, colors: look } })
    } catch (e) {
      setError(authErrorMessage(e))
      setSaving(false)
    }
  }

  const footer = (
    <View style={styles.footer}>
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <AuthButton label="다음" onPress={submit} disabled={!trimmed} loading={saving} />
    </View>
  )

  return (
    <AuthLayout label="STEP 1 / 3" title="나를 만들어요" onBack={back} footer={footer}>
      <Text style={styles.desc}>고르는 대로 바로 바뀌어요. 옷은 나중에 상점에서 바꿀 수 있어요.</Text>

      <View style={styles.preview}>
        <View style={styles.character} accessible accessibilityRole="image" accessibilityLabel="내 캐릭터 미리보기">
          <PixelCharacter parts={parts} colors={look} scale={SCALE} style={styles.sprite} />
        </View>
      </View>

      <Pills style={styles.gender} label="성별" options={GENDERS} value={body} onChange={setBody} />
      <Pills style={styles.next} label="머리" options={HAIRS} value={hair} onChange={setPickedHair} />
      <View style={[styles.next, styles.colorRow]}>
        <Swatches label="머리색" options={HAIR_CHOICES} value={hairColor} onChange={setHairColor} />
        <Swatches label="피부색" options={SKIN_CHOICES} value={skinColor} onChange={setSkinColor} />
      </View>

      <View style={styles.nickname}>
        <View style={styles.nicknameHead}>
          <Text style={styles.label}>닉네임</Text>
          <Text style={styles.label}>
            {nickname.length}/{NICKNAME_MAX}
          </Text>
        </View>
        <TextInput
          value={nickname}
          onChangeText={(v) => {
            setNickname(v)
            setError(null)
          }}
          maxLength={NICKNAME_MAX}
          placeholder="짝꿍에게 보이는 이름"
          placeholderTextColor={colors.faint}
          autoCorrect={false}
          returnKeyType="done"
          style={styles.input}
          accessibilityLabel="닉네임"
        />
      </View>
    </AuthLayout>
  )
}

const styles = StyleSheet.create({
  desc: { marginTop: 6, fontSize: 14, lineHeight: 20, color: colors.muted },
  preview: { marginTop: 16, height: 176, borderRadius: 24, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 18 },
  character: { width: BOUNDS.w * SCALE, height: BOUNDS.h * SCALE },
  sprite: { position: 'absolute', left: -BOUNDS.x * SCALE, top: -BOUNDS.y * SCALE },
  label: { fontSize: 11, letterSpacing: 0.6, color: colors.muted },
  gender: { marginTop: 16 },
  next: { marginTop: 14 },
  pills: { marginTop: 6, flexDirection: 'row', gap: 8 },
  pill: { flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.lineSoft },
  pillOn: { backgroundColor: colors.text },
  pillText: { fontSize: 14, color: colors.text },
  pillTextOn: { color: colors.white },
  colorRow: { flexDirection: 'row', gap: 20 },
  swatchGroup: { flex: 1 },
  swatches: { marginTop: 6, flexDirection: 'row', gap: 6 },
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.text, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  swatchOn: { borderWidth: 2 },
  swatchColor: { width: 30, height: 30, borderRadius: 15 },
  nickname: { marginTop: 16 },
  nicknameHead: { flexDirection: 'row', justifyContent: 'space-between' },
  input: { height: 44, padding: 0, borderBottomWidth: 1.5, borderBottomColor: colors.line, fontSize: 20, color: colors.text },
  footer: { paddingBottom: 18 },
  error: { marginBottom: 10, fontSize: 13, color: colors.danger, textAlign: 'center' },
})
