import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Path } from 'react-native-svg'
import { fileUrl } from '../../api/client.js'
import { editAnswer, fetchQuestion, uploadPhoto, writeAnswer } from '../../api/qna.js'
import { Text } from '../../components/AppText.js'
import ConfirmDialogModal from '../../components/ConfirmDialogModal.js'
import { colors } from '../../theme/colors.js'
import { authErrorMessage } from '../auth/authMessages.js'
import { answerDraftKey, loadPhotoDraft, savePhotoDraft } from './drafts.js'
import Photo from './Photo.js'
import PhotoPair, { TILE_RATIO } from './PhotoPair.js'
import PhotoSourceSheet from './PhotoSourceSheet.js'
import { pickPhoto } from './pickPhoto.js'
import { QUESTION_TOP, QuestionHeader, QuestionTitle } from './QuestionHeader.js'
import { CATEGORY_LABELS } from './questionText.js'

const PICK_FAILED = {
  CAMERA: '사진을 찍지 못했어요. 다시 찍거나 앨범에서 골라 주세요',
  ALBUM: '사진을 열지 못했어요. 다른 사진으로 골라 주세요',
}

/**
 * 사진 질문에 답하기. 이미 답했으면(detail.me.answer) 그 사진을 바꾼다.
 * 고르기만 하고 나가면 사진을 남겨 두고 다시 열 때 이어서 보낸다. 바꾸는 중에 나가면 버릴지 물어본다.
 * props는 WriteAnswer와 같다.
 */
export default function WritePhoto({ detail, onSaved, onBack, backRef }) {
  const insets = useSafeAreaInsets()
  const draftKey = answerDraftKey(detail)
  const [answer, setAnswer] = useState(detail.me.answer) // 바꿀 답. 없으면 새로 올린다
  const [photo, setPhoto] = useState(() => (detail.me.answer ? null : loadPhotoDraft(draftKey))) // 새로 고른 사진 { uri, url }
  const [sheet, setSheet] = useState(null) // 고르는 창: 'PICK' | 'DENIED'
  const [picking, setPicking] = useState(false)
  const [progress, setProgress] = useState(null) // 보내는 중이면 0~1
  const [error, setError] = useState(null)
  const [asking, setAsking] = useState(false)
  const uploading = useRef(null) // 올리는 중이면 멈출 수 있는 AbortController

  const sending = progress !== null
  const busy = sending || picking
  const ready = photo !== null && !busy
  const shown = photo?.uri ?? (answer && fileUrl(answer.photoUrl))

  const keep = (next) => {
    setPhoto(next)
    if (!answer) savePhotoDraft(draftKey, next)
  }

  // 올리는 중이면 나가지 않고 멈추기만 한다. 답을 저장하는 잠깐은 기다린다
  const back = () => {
    if (sending) uploading.current?.abort()
    else if (sheet) setSheet(null)
    else if (asking) setAsking(false)
    else if (answer && photo) setAsking(true)
    else onBack()
  }
  useEffect(() => {
    backRef.current = back
    return () => {
      backRef.current = null
    }
  })
  useEffect(() => () => uploading.current?.abort(), [])

  const pick = async (source) => {
    setSheet(null)
    setError(null)
    setPicking(true)
    try {
      const uri = await pickPhoto(source)
      if (uri) keep({ uri, url: null })
    } catch (e) {
      if (e.code === 'CAMERA_DENIED') setSheet('DENIED')
      else setError(PICK_FAILED[source])
    }
    setPicking(false)
  }

  const done = (next) => {
    savePhotoDraft(draftKey, null)
    onSaved(next)
  }

  const send = async () => {
    if (!ready) return
    setError(null)
    setProgress(0)
    let { url } = photo
    try {
      // 앞서 올리기는 됐는데 저장만 실패했으면 다시 올리지 않는다
      if (!url) {
        uploading.current = new AbortController()
        url = await uploadPhoto(photo.uri, { onProgress: setProgress, signal: uploading.current.signal })
        keep({ ...photo, url })
      }
      uploading.current = null
      setProgress(1)
      done(answer ? await editAnswer(detail, answer.id, url) : await writeAnswer(detail, url))
      return
    } catch (e) {
      uploading.current = null
      // 앞서 보낸 답이 저장됐는데 응답만 못 받았거나, 다른 기기에서 먼저 답했다
      const saved = e.code === 'ALREADY_ANSWERED' ? await fetchQuestion(detail.coupleQuestionId).catch(() => null) : null
      if (saved?.me.answer) {
        if (saved.me.answer.photoUrl === url) return done(saved)
        savePhotoDraft(draftKey, null)
        setAnswer(saved.me.answer)
        setError('이미 보낸 사진이 있어요. 이 사진으로 바꾸려면 한 번 더 눌러 주세요')
      } else if (e.code !== 'CANCELED') {
        if (e.code === 'INVALID_IMAGE_URL') keep({ ...photo, url: null })
        setError(`보내지 못했어요. 고른 사진은 그대로 있어요\n${authErrorMessage(e)}`)
      }
    }
    setProgress(null)
  }

  const percent = Math.round((progress ?? 0) * 100)
  const label = error && photo ? '다시 보내기' : answer ? '사진 바꾸기' : '사진 보내기'

  let mine
  if (shown) {
    mine = (
      <Photo key={shown} uri={shown} label={photo ? '고른 사진, 다시 고르기' : '내 사진, 바꾸기'} onPress={busy ? undefined : () => setSheet('PICK')} style={styles.tile}>
        {!busy && (
          <View style={styles.change}>
            <Text style={styles.changeText} maxFontSizeMultiplier={1.2}>
              {photo ? '다시 고르기' : '바꾸기'}
            </Text>
          </View>
        )}
        {picking && (
          <View style={styles.cover}>
            <ActivityIndicator color={colors.white} />
          </View>
        )}
        {sending && (
          <View style={styles.cover} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}>
            <Text style={styles.percent}>{progress < 1 ? `${percent}%` : '저장하는 중'}</Text>
            <View style={styles.track}>
              <View style={[styles.bar, { width: `${percent}%` }]} />
            </View>
            {progress < 1 && (
              <Pressable onPress={() => uploading.current?.abort()} hitSlop={12} accessibilityRole="button" accessibilityLabel="보내기 멈추기">
                <Text style={styles.stop}>멈추기</Text>
              </Pressable>
            )}
          </View>
        )}
      </Photo>
    )
  } else {
    mine = (
      <Pressable
        onPress={() => setSheet('PICK')}
        disabled={picking}
        accessibilityRole="button"
        accessibilityLabel="사진 찍기 또는 앨범에서 고르기"
        accessibilityState={{ busy: picking }}
        style={({ pressed }) => [styles.tile, styles.empty, pressed && styles.pressed]}
      >
        {picking ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            <Svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M4 7.5h3.2L8.8 5h6.4l1.6 2.5H20a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5z" />
              <Circle cx={12} cy={13} r={3.6} />
            </Svg>
            <Text style={styles.emptyText}>찍기  앨범</Text>
          </>
        )}
      </Pressable>
    )
  }

  return (
    <View style={styles.flex}>
      <QuestionHeader no={detail.no} onBack={back} />
      <ScrollView contentContainerStyle={styles.content}>
        <QuestionTitle caption={CATEGORY_LABELS[detail.category]} content={detail.content} date={detail.date} />
        <PhotoPair detail={detail} mine={mine} />
        {error && (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        )}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 18) }]}>
        <Pressable
          onPress={send}
          disabled={!ready}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled: !ready, busy: sending }}
          style={({ pressed }) => [styles.send, !ready && !sending && styles.sendOff, pressed && styles.pressed]}
        >
          {sending ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.sendText} maxFontSizeMultiplier={1.2}>
              {label}
            </Text>
          )}
        </Pressable>
      </View>

      {sheet && <PhotoSourceSheet denied={sheet === 'DENIED'} onPick={pick} onClose={() => setSheet(null)} />}
      <ConfirmDialogModal
        visible={asking}
        title="새로 고른 사진을 버릴까요?"
        message="원래 사진은 그대로 남아 있어요"
        confirmLabel="버리기"
        cancelLabel="계속하기"
        destructive
        onCancel={() => setAsking(false)}
        onConfirm={onBack}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingTop: QUESTION_TOP, paddingHorizontal: 24, paddingBottom: 16 },
  tile: { aspectRatio: TILE_RATIO },
  empty: { borderRadius: 20, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.primaryLine, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.white },
  emptyText: { fontSize: 13, color: colors.text },
  change: { position: 'absolute', bottom: 10, minHeight: 28, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.white },
  changeText: { fontSize: 11, color: colors.text },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: 'rgba(26, 26, 26, 0.45)' },
  percent: { fontSize: 15, color: colors.white },
  track: { width: '64%', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.4)' },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.white },
  stop: { fontSize: 12, color: colors.white, textDecorationLine: 'underline' },
  error: { marginTop: 16, fontSize: 12, lineHeight: 18, color: colors.danger, textAlign: 'center' },
  footer: { paddingTop: 10, paddingHorizontal: 24 },
  send: { minHeight: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text },
  sendOff: { backgroundColor: colors.border },
  sendText: { fontSize: 15, color: colors.white },
  pressed: { opacity: 0.8 },
})
