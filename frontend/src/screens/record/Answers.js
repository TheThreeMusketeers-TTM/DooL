import { useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { fileUrl } from '../../api/client.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { ANSWER_GAP, NAME_TO_TEXT, QUESTION_TO_ANSWER } from './answerSpacing.js'
import ChatBar from './ChatBar.js'
import Photo from './Photo.js'
import PhotoPair, { TILE_RATIO } from './PhotoPair.js'
import PhotoViewer from './PhotoViewer.js'
import PokeCard from './PokeCard.js'
import { QUESTION_TOP, QuestionHeader, QuestionTitle } from './QuestionHeader.js'
import { CATEGORY_LABELS } from './questionText.js'
import { usePhotoFit } from './usePhotoFit.js'

const PAGE_BOTTOM = 16

const photoOf = ({ nickname, answer }) => ({ uri: fileUrl(answer.photoUrl), label: `${nickname}의 사진` })

// 한 사람의 답. 이름은 색으로만 구분한다. onEdit이 있으면 내 답이다
function Side({ person: { answer, nickname }, color, onEdit }) {
  return (
    <View>
      <View style={styles.who}>
        <Text style={[styles.name, { color }]} accessibilityRole="header" accessibilityLabel={`${nickname}의 답`}>
          {nickname}
        </Text>
        {onEdit && (
          <Pressable onPress={onEdit} hitSlop={12} accessibilityRole="button" accessibilityLabel="내 답 수정" style={({ pressed }) => pressed && styles.pressed}>
            <Text style={styles.edit}>수정</Text>
          </Pressable>
        )}
      </View>
      <Text style={[styles.answer, !answer && styles.notYet]} lineBreakStrategyIOS="hangul-word">
        {answer ? answer.content : '아직 답하지 않았어요'}
      </Text>
    </View>
  )
}

/**
 * 내가 답한 질문. 둘 다 답했으면 두 답을, 나만 답했으면 내 답과 콕 찌르기를 보여 준다.
 * 맨 아래에는 늘 채팅 줄이 있고, 길면 그 위쪽만 스크롤된다.
 * @param {object} props.detail fetchQuestion 결과
 * @param {object|null} props.pet 콕 찌르기 카드에 보일 우리 펫. 못 받았으면 null
 * @param {boolean} props.isToday 오늘의 질문인지 (지난 문답이면 "다음 질문은 내일 나와요"를 숨긴다)
 * @param {boolean} props.failed 새로 받지 못했는지. 보던 내용은 그대로 둔다
 * @param {() => void} props.onChat 채팅 화면 열기
 */
export default function Answers({ detail, pet, isToday, failed, refreshing, onRefresh, onBack, onEdit, onPoke, onChat }) {
  const { me, partner, bothAnswered } = detail
  const photo = detail.type === 'PHOTO'
  const [viewing, setViewing] = useState(null) // 크게 보는 사진
  const { tileHeight, onViewLayout, onCardLayout } = usePhotoFit(photo && !bothAnswered, PAGE_BOTTOM)

  return (
    <View style={styles.flex}>
      <QuestionHeader no={detail.no} onBack={onBack} />
      <ScrollView
        onLayout={onViewLayout}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        {failed && (
          <Text style={styles.notice} accessibilityRole="alert">
            새로 불러오지 못했어요. 아래로 당겨서 다시 시도해 주세요
          </Text>
        )}
        <QuestionTitle caption={CATEGORY_LABELS[detail.category]} content={detail.content} date={detail.date} />
        <View style={photo ? undefined : styles.sides}>
          {photo ? (
            <PhotoPair
              detail={detail}
              mine={<Photo key={me.answer.photoUrl} {...photoOf(me)} onPress={() => setViewing(photoOf(me))} style={tileHeight ? { height: tileHeight } : styles.tile} />}
              tileHeight={tileHeight}
              onEdit={onEdit}
              onPartnerPhoto={() => setViewing(photoOf(partner))}
            />
          ) : bothAnswered ? (
            <>
              <Side person={partner} color={colors.heart} />
              <Side person={me} color={colors.primary} onEdit={onEdit} />
            </>
          ) : (
            <>
              <Side person={me} color={colors.primary} onEdit={onEdit} />
              <Side person={partner} color={colors.heart} />
            </>
          )}
        </View>
        {!bothAnswered && (
          <View style={styles.poke} onLayout={onCardLayout}>
            <PokeCard partnerName={partner.nickname} pet={pet} remaining={detail.remainingPokes} onPoke={onPoke} />
          </View>
        )}
        {bothAnswered && isToday && <Text style={styles.foot}>다음 질문은 내일 나와요</Text>}
      </ScrollView>
      <ChatBar detail={detail} onOpen={onChat} />
      <PhotoViewer photo={viewing} onClose={() => setViewing(null)} />
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingTop: QUESTION_TOP, paddingBottom: PAGE_BOTTOM, paddingHorizontal: 24 },
  notice: { marginBottom: 12, fontSize: 12, lineHeight: 18, color: colors.danger, textAlign: 'center' },
  sides: { marginTop: QUESTION_TO_ANSWER, gap: ANSWER_GAP },
  who: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, fontSize: 12, lineHeight: 17 },
  edit: { fontSize: 12, lineHeight: 17, color: colors.muted },
  answer: { marginTop: NAME_TO_TEXT, fontSize: 16, lineHeight: 27, color: colors.text },
  notYet: { color: colors.muted },
  tile: { aspectRatio: TILE_RATIO },
  poke: { marginTop: ANSWER_GAP },
  foot: { marginTop: 'auto', paddingTop: 40, fontSize: 12, color: colors.muted, textAlign: 'center' },
  pressed: { opacity: 0.6 },
})
