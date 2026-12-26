import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'
import { fileUrl } from '../../api/client.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import Photo from './Photo.js'
import { withTopic } from './questionText.js'

/** 사진 한 칸의 비율 (디자인 3 : 4.2) */
export const TILE_RATIO = 3 / 4.2

function LockedTile({ nickname, answered }) {
  const title = answered ? `${withTopic(nickname)} 올렸어요` : `${nickname} 아직`
  return (
    <View style={styles.locked} accessible accessibilityLabel={`${title}, 둘 다 올리면 열려요`}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Rect x={4} y={11} width={16} height={10} rx={2.5} />
        <Path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
      </Svg>
      <Text style={styles.lockedTitle}>{title}</Text>
      <Text style={styles.lockedText}>둘 다 올리면 열려요</Text>
    </View>
  )
}

function Name({ nickname, color, onEdit }) {
  return (
    <View style={styles.name}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.nameText} numberOfLines={1}>
        {nickname}
      </Text>
      {onEdit && (
        <Pressable onPress={onEdit} hitSlop={12} accessibilityRole="button" accessibilityLabel="내 사진 바꾸기" style={({ pressed }) => pressed && styles.pressed}>
          <Text style={styles.edit}>· 수정</Text>
        </Pressable>
      )}
    </View>
  )
}

/**
 * 사진 질문의 두 칸. 왼쪽이 나, 오른쪽이 짝꿍이다. 둘 다 올리기 전에는 서버가 짝꿍 사진을 주지 않아 잠긴 칸을 보여 준다.
 * @param {object} props.detail fetchQuestion 결과
 * @param {React.ReactNode} props.mine 내 칸
 * @param {() => void} [props.onEdit] 있으면 내 이름 옆에 "· 수정"
 * @param {() => void} [props.onPartnerPhoto] 짝꿍 사진을 눌렀을 때
 * @param {React.ReactNode} [props.myNote] 내 이름 아래에 붙일 것
 * @param {React.ReactNode} [props.partnerNote] 짝꿍 이름 아래에 붙일 것
 */
export default function PhotoPair({ detail: { me, partner }, mine, onEdit, onPartnerPhoto, myNote, partnerNote }) {
  const theirs = partner.answer?.photoUrl
  return (
    <View style={styles.pair}>
      <View style={styles.column}>
        {mine}
        <Name nickname={me.nickname} color={colors.primary} onEdit={onEdit} />
        {myNote}
      </View>
      <View style={styles.column}>
        {theirs ? (
          <Photo key={theirs} uri={fileUrl(theirs)} label={`${partner.nickname}의 사진`} onPress={onPartnerPhoto} style={styles.tile} />
        ) : (
          <LockedTile nickname={partner.nickname} answered={partner.answered} />
        )}
        <Name nickname={partner.nickname} color={colors.heart} />
        {partnerNote}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  pair: { marginTop: 22, flexDirection: 'row', gap: 10 },
  column: { flex: 1 },
  tile: { aspectRatio: TILE_RATIO },
  locked: { aspectRatio: TILE_RATIO, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, backgroundColor: colors.primarySoft },
  lockedTitle: { marginTop: 10, fontSize: 13, lineHeight: 18, color: colors.text, textAlign: 'center' },
  lockedText: { marginTop: 6, fontSize: 11, lineHeight: 16, color: colors.muted, textAlign: 'center' },
  name: { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  nameText: { flexShrink: 1, fontSize: 12, color: colors.text },
  edit: { marginLeft: -2, fontSize: 12, color: colors.muted },
  pressed: { opacity: 0.6 },
})
