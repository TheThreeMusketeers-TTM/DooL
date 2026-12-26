import { useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { fileUrl } from '../../api/client.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import CommentButton from './CommentButton.js'
import Photo from './Photo.js'
import PhotoPair, { TILE_RATIO } from './PhotoPair.js'
import PhotoViewer from './PhotoViewer.js'
import PokeCard from './PokeCard.js'
import { QuestionHeader, QuestionTitle } from './QuestionHeader.js'
import { CATEGORY_LABELS, answerTime } from './questionText.js'

const LOCKED_LINES = ['92%', '70%', '48%']

const timeOf = (answer) => `${answerTime(answer.createdAt)}${answer.edited ? ' · 수정됨' : ''}`

const photoOf = ({ nickname, answer }) => ({ uri: fileUrl(answer.photoUrl), label: `${nickname}의 사진` })

// 한 사람의 답. onEdit이 있으면 내 답이다. 수정은 둘 다 답함(editByName)이면 이름 옆, 나만 답함이면 맨 오른쪽.
// noLine이면 위 구분선 없이 간격으로만 나눈다
function Side({ person, color, onEdit, editByName = false, noLine = false, children }) {
  const { answer, nickname } = person
  const edit = onEdit && (
    <Pressable onPress={onEdit} hitSlop={12} accessibilityRole="button" accessibilityLabel="내 답 수정" style={({ pressed }) => pressed && styles.pressed}>
      <Text style={editByName ? styles.editByName : styles.edit}>{editByName ? '· 수정' : '수정'}</Text>
    </Pressable>
  )
  return (
    <View style={[styles.side, noLine && styles.noLine]}>
      <View style={styles.sideHead}>
        <View style={styles.who}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <Text style={styles.name} accessibilityRole="header" accessibilityLabel={answer ? `${nickname}의 답` : `${nickname}의 답, 아직`}>
            {nickname}
          </Text>
          {editByName && edit}
        </View>
        <Text style={styles.time}>{answer ? timeOf(answer) : '아직'}</Text>
        {!editByName && edit}
      </View>
      {answer ? (
        <Text style={styles.answer} lineBreakStrategyIOS="hangul-word">
          {answer.content}
        </Text>
      ) : (
        <View style={styles.locked}>
          {LOCKED_LINES.map((width) => (
            <View key={width} style={[styles.lockedLine, { width }]} />
          ))}
        </View>
      )}
      {children}
    </View>
  )
}

/**
 * 내가 답한 질문. 둘 다 답했으면 두 답과 답마다 댓글 버튼을, 나만 답했으면 내 답과 잠긴 짝꿍 답·콕 찌르기를 보여 준다.
 * @param {object} props.detail fetchQuestion 결과
 * @param {object|null} props.pet 콕 찌르기 카드에 보일 우리 펫. 못 받았으면 null
 * @param {boolean} props.isToday 오늘의 질문인지 (지난 문답이면 "다음 질문은 내일 나와요"를 숨긴다)
 * @param {boolean} props.failed 새로 받지 못했는지. 보던 내용은 그대로 둔다
 * @param {(answerId: number) => void} props.onTalk 그 답의 채팅창 열기
 */
export default function Answers({ detail, pet, isToday, failed, refreshing, onRefresh, onBack, onEdit, onPoke, onTalk }) {
  const { me, partner, bothAnswered, talks } = detail
  const photo = detail.type === 'PHOTO'
  const [viewing, setViewing] = useState(null) // 크게 보는 사진
  const commentsOf = ({ nickname, answer: { id } }) => <CommentButton count={talks[id]?.length ?? null} owner={nickname} narrow={photo} onPress={() => onTalk(id)} />
  const photoNote = (person) => (
    <>
      <Text style={[styles.photoTime, !bothAnswered && styles.photoNoteLast]}>{timeOf(person.answer)}</Text>
      {bothAnswered && commentsOf(person)}
    </>
  )

  return (
    <View style={styles.flex}>
      <QuestionHeader no={detail.no} onBack={onBack} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        {failed && (
          <Text style={styles.notice} accessibilityRole="alert">
            새로 불러오지 못했어요. 아래로 당겨서 다시 시도해 주세요
          </Text>
        )}
        <QuestionTitle caption={CATEGORY_LABELS[detail.category]} done={bothAnswered} content={detail.content} />
        <View style={photo ? undefined : styles.sides}>
          {photo ? (
            <PhotoPair
              detail={detail}
              mine={<Photo key={me.answer.photoUrl} {...photoOf(me)} onPress={() => setViewing(photoOf(me))} style={styles.tile} />}
              onEdit={onEdit}
              onPartnerPhoto={() => setViewing(photoOf(partner))}
              myNote={photoNote(me)}
              partnerNote={partner.answer && photoNote(partner)}
            />
          ) : bothAnswered ? (
            <>
              <Side person={partner} color={colors.heart}>
                {commentsOf(partner)}
              </Side>
              <Side person={me} color={colors.primary} onEdit={onEdit} editByName noLine>
                {commentsOf(me)}
              </Side>
            </>
          ) : (
            <>
              <Side person={me} color={colors.primary} onEdit={onEdit} />
              <Side person={partner} color={colors.heart} />
            </>
          )}
          {!bothAnswered && <PokeCard partnerName={partner.nickname} pet={pet} remaining={detail.remainingPokes} onPoke={onPoke} />}
        </View>
        {!bothAnswered && <Text style={styles.foot}>{photo ? '둘 다 올리면 서로의 사진이 열려요' : '둘 다 답하면 서로의 답이 열려요'}</Text>}
        {bothAnswered && isToday && <Text style={styles.foot}>다음 질문은 내일 나와요</Text>}
      </ScrollView>
      <PhotoViewer photo={viewing} onClose={() => setViewing(null)} />
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingTop: 8, paddingHorizontal: 24 },
  notice: { marginBottom: 12, fontSize: 12, lineHeight: 18, color: colors.danger, textAlign: 'center' },
  sides: { marginTop: 22 },
  side: { paddingVertical: 20, borderTopWidth: 1, borderTopColor: colors.line },
  noLine: { paddingTop: 8, borderTopWidth: 0 }, // 앞 답의 아래 여백 20과 더해 28
  sideHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, fontSize: 11, color: colors.text },
  editByName: { marginLeft: -2, fontSize: 11, color: colors.muted },
  time: { fontSize: 11, color: colors.muted },
  edit: { marginLeft: 2, fontSize: 11, color: colors.text, textDecorationLine: 'underline' },
  answer: { marginTop: 10, fontSize: 17, lineHeight: 29, color: colors.text },
  tile: { aspectRatio: TILE_RATIO },
  photoTime: { marginTop: 6, paddingHorizontal: 4, fontSize: 11, color: colors.muted },
  photoNoteLast: { marginBottom: 20 },
  locked: { marginTop: 14, gap: 10 },
  lockedLine: { height: 12, borderRadius: 6, backgroundColor: colors.lineSoft },
  foot: { marginTop: 'auto', paddingTop: 12, paddingBottom: 16, fontSize: 12, color: colors.muted, textAlign: 'center' },
  pressed: { opacity: 0.6 },
})
