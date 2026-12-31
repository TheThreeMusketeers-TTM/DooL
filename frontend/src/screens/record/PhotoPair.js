import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'
import { fileUrl } from '../../api/client.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import Photo from './Photo.js'
import { withTopic } from './questionText.js'
import { NAME_TO_TEXT, QUESTION_TO_ANSWER } from './answerSpacing.js'

/** 사진 한 칸의 비율 (디자인 3 : 4.2) */
export const TILE_RATIO = 3 / 4.2

function LockedTile({ nickname, answered, style }) {
  const title = answered ? `${withTopic(nickname)} 올렸어요` : `${nickname} 아직`
  return (
    <View style={[styles.locked, style]} accessible accessibilityLabel={`${title}, 둘 다 올리면 열려요`}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Rect x={4} y={11} width={16} height={10} rx={2.5} />
        <Path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
      </Svg>
      <Text style={styles.lockedTitle}>{title}</Text>
      <Text style={styles.lockedText}>둘 다 올리면 열려요</Text>
    </View>
  )
}

// 사진 아래 가운데에 이름. 안 올렸으면 옆에 '아직'을 붙인다
function Name({ person: { nickname, answered }, color, onEdit }) {
  return (
    <View style={styles.name}>
      <Text style={[styles.nameText, { color }]} numberOfLines={1}>
        {nickname}
      </Text>
      {!answered && <Text style={styles.gray}>아직</Text>}
      {onEdit && (
        <Pressable onPress={onEdit} hitSlop={12} accessibilityRole="button" accessibilityLabel="내 사진 바꾸기" style={({ pressed }) => pressed && styles.pressed}>
          <Text style={styles.gray}>수정</Text>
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
 * @param {number} [props.tileHeight] 사진 한 칸의 높이. 없으면 3 : 4.2 비율
 */
export default function PhotoPair({ detail: { me, partner }, mine, onEdit, onPartnerPhoto, tileHeight }) {
  const tile = tileHeight ? { height: tileHeight } : styles.tile
  const theirs = partner.answer?.photoUrl
  return (
    <View style={styles.pair}>
      <View style={styles.column}>
        {mine}
        <Name person={me} color={colors.primary} onEdit={onEdit} />
      </View>
      <View style={styles.column}>
        {theirs ? (
          <Photo key={theirs} uri={fileUrl(theirs)} label={`${partner.nickname}의 사진`} onPress={onPartnerPhoto} style={tile} />
        ) : (
          <LockedTile nickname={partner.nickname} answered={partner.answered} style={tile} />
        )}
        <Name person={partner} color={colors.heart} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  pair: { marginTop: QUESTION_TO_ANSWER, flexDirection: 'row', gap: 10 },
  column: { flex: 1 },
  tile: { aspectRatio: TILE_RATIO },
  locked: { borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, backgroundColor: colors.primarySoft },
  lockedTitle: { marginTop: 10, fontSize: 13, lineHeight: 18, color: colors.text, textAlign: 'center' },
  lockedText: { marginTop: 6, fontSize: 11, lineHeight: 16, color: colors.muted, textAlign: 'center' },
  name: { marginTop: NAME_TO_TEXT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 4 },
  nameText: { flexShrink: 1, fontSize: 12, lineHeight: 17 },
  gray: { fontSize: 12, lineHeight: 17, color: colors.muted },
  pressed: { opacity: 0.6 },
})
