import { Camera, CameraView } from 'expo-camera'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Animated, AppState, Linking, Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { findClip, saveClip, uploadVideo } from '../../api/timelapse.js'
import { Text } from '../../components/AppText.js'
import ConfirmDialogModal from '../../components/ConfirmDialogModal.js'
import { colors } from '../../theme/colors.js'
import { authErrorMessage } from '../auth/authMessages.js'
import ClipPreview from './ClipPreview.js'
import RecordButton from './RecordButton.js'
import { LENS, ZOOM_STEPS, limitZoom, pinchDistance, zoomText, zoomValue } from './cameraZoom.js'
import { MAX_SECONDS, clipSeconds, pickVideo } from './pickVideo.js'

const ZOOM_LABEL_MS = 1000 // 손을 뗀 뒤 배율 알약을 남겨 두는 시간
const MIN_MS = 1000 // 이보다 짧으면 잘못 누른 것으로 본다

const TOO_SHORT = '너무 짧아요. 1초보다 길게 찍어 주세요'
const RECORD_FAILED = '영상을 찍지 못했어요. 다시 찍어 주세요'
const OPEN_FAILED = '영상을 열지 못했어요. 다른 영상으로 골라 주세요'
const TOO_LONG = `${MAX_SECONDS}초까지만 올릴 수 있어요\n더 짧은 영상으로 골라 주세요`
// 공용 문구(authMessages)는 사진 기준이라 영상에 맞게 바꾼다
const SEND_ERRORS = {
  FILE_TOO_LARGE: '영상이 너무 커요. 다른 영상으로 골라 주세요',
  UNSUPPORTED_FILE_TYPE: '올릴 수 없는 영상이에요. 다른 영상으로 골라 주세요',
  NOT_COUPLED: '짝꿍과 연결한 뒤에 올릴 수 있어요',
}

const STATUS = { READY: 'READY · 오늘 일상', RECORDING: 'REC · 녹화 중' }
const GUIDE = {
  READY: `누르면 시작하고 ${MAX_SECONDS}초가 되면 멈춰요`,
  DONE: '다시 찍거나 올릴 수 있어요',
}

function Blink() {
  const [opacity] = useState(() => new Animated.Value(1))
  useEffect(() => {
    const step = (toValue) => Animated.timing(opacity, { toValue, duration: 700, useNativeDriver: true })
    const blink = Animated.loop(Animated.sequence([step(0.35), step(1)]))
    blink.start()
    return () => blink.stop()
  }, [opacity])
  return <Animated.View style={[styles.dot, { opacity }]} />
}

// 카메라 위의 1x · 2x · 5x. 딱 그 배율일 때만 흰 동그라미가 켜진다
function ZoomButtons({ zoom, onPick }) {
  return (
    <View style={styles.zooms} pointerEvents="box-none">
      {ZOOM_STEPS.map((step) => (
        <Pressable
          key={step}
          onPress={() => onPick(step)}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`${step}배로 보기`}
          accessibilityState={{ selected: zoom === step }}
          style={[styles.zoom, zoom === step && styles.zoomOn]}
        >
          <Text style={[styles.zoomText, zoom === step && styles.zoomTextOn]} allowFontScaling={false}>
            {step}x
          </Text>
        </Pressable>
      ))}
    </View>
  )
}

function SideButton({ label, disabled, onPress, children }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [styles.side, disabled && styles.off, pressed && styles.pressed]}
    >
      {children ?? (
        <Text style={styles.sideText} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {label}
        </Text>
      )}
    </Pressable>
  )
}

/**
 * 촬영 화면: 최대 10초를 찍거나 앨범에서 골라 올린다.
 * @param {(clip: object) => void} props.onSaved 올린 클립. 부모가 화면을 닫는다
 */
export default function RecordClip({ onSaved, onClose }) {
  const insets = useSafeAreaInsets()
  const [access, setAccess] = useState(null) // 권한 { camera, mic }. 묻는 중이면 null
  const [ready, setReady] = useState(false) // 카메라가 켜졌는지
  const [broken, setBroken] = useState(false) // 카메라를 켜지 못함
  const [facing, setFacing] = useState('back')
  const [zoom, setZoom] = useState(1) // 배율
  const [pinching, setPinching] = useState(false) // 배율 알약을 보이는지
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [clip, setClip] = useState(null) // 찍거나 고른 영상 { uri, seconds, url }. url은 이미 올렸으면 서버 주소
  const [picking, setPicking] = useState(false)
  const [progress, setProgress] = useState(null) // 올리는 중이면 0~1
  const [error, setError] = useState(null)
  const [sendFailed, setSendFailed] = useState(false)
  const [asking, setAsking] = useState(false)
  const camera = useRef(null)
  const run = useRef(null) // 녹화 중 { startedAt, seconds, stopped }
  const pinch = useRef(null) // 두 손가락을 댄 순간 { distance, zoom }
  const pinchTimer = useRef(null)
  const uploading = useRef(null) // 올리는 중이면 멈출 수 있는 AbortController
  const alive = useRef(true)

  const sending = progress !== null
  const mode = recording ? 'RECORDING' : clip ? 'DONE' : 'READY'

  const stop = () => {
    if (!run.current) return
    run.current.stopped = true
    camera.current?.stopRecording()
  }

  useEffect(() => {
    alive.current = true
    let asked = false
    const read = async (askCamera, askMic) => {
      const allowed = (await askCamera()).granted
      const mic = allowed && (await askMic()).granted
      if (alive.current) setAccess({ camera: allowed, mic })
    }
    read(Camera.requestCameraPermissionsAsync, Camera.requestMicrophonePermissionsAsync)
      .catch(() => alive.current && setBroken(true))
      .finally(() => {
        asked = true
      })
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') stop()
      // 설정에서 권한을 바꾸고 돌아왔을 수 있다
      else if (asked) read(Camera.getCameraPermissionsAsync, Camera.getMicrophonePermissionsAsync).catch(() => {})
    })
    return () => {
      alive.current = false
      sub.remove()
      clearTimeout(pinchTimer.current)
      uploading.current?.abort()
    }
  }, [])

  const record = async () => {
    const now = { startedAt: Date.now(), seconds: 0, stopped: false }
    run.current = now
    setError(null)
    setElapsed(0)
    setRecording(true)
    let uri = null
    try {
      // 720p · H.264: 용량이 작고 두 폰에서 모두 열린다 (codec은 아이폰에만 있는 설정)
      uri = (await camera.current.recordAsync({ maxDuration: MAX_SECONDS, progressUpdateInterval: 0.1, codec: 'avc1' }))?.uri
    } catch {
      // 너무 빨리 멈추면 폰이 저장할 영상이 없어 실패로 끝난다. 아래에서 길이로 가린다
    }
    run.current = null
    if (!alive.current) return
    const passed = Date.now() - now.startedAt
    if (now.stopped && passed < MIN_MS) setError(TOO_SHORT)
    else if (!uri) setError(RECORD_FAILED)
    else setClip({ uri, seconds: clipSeconds(now.seconds || passed / 1000), url: null })
    setSendFailed(false)
    setRecording(false)
  }

  const tick = ({ duration }) => {
    if (!run.current) return
    run.current.seconds = duration
    setElapsed(Math.min(MAX_SECONDS, duration))
    // 시작하자마자 누른 멈춤은 폰이 놓칠 수 있어 녹화가 시작된 뒤 다시 멈춘다
    if (run.current.stopped) camera.current?.stopRecording()
  }

  const pinchMove = (e) => {
    const distance = pinchDistance(e)
    if (!distance) {
      if (!pinch.current) return
      pinch.current = null
      pinchTimer.current = setTimeout(() => setPinching(false), ZOOM_LABEL_MS)
    } else if (!pinch.current) {
      clearTimeout(pinchTimer.current)
      pinch.current = { distance, zoom }
      setPinching(true)
    } else setZoom(limitZoom((pinch.current.zoom * distance) / pinch.current.distance))
  }

  // 핀치가 아니라 버튼으로 바꾸거나 카메라를 새로 켤 때는 알약을 바로 치운다
  const resetZoom = (scale) => {
    clearTimeout(pinchTimer.current)
    pinch.current = null
    setPinching(false)
    setZoom(scale)
  }

  const flip = () => {
    setFacing(facing === 'back' ? 'front' : 'back')
    resetZoom(1)
  }

  const pick = async () => {
    setError(null)
    setPicking(true)
    try {
      const picked = await pickVideo()
      if (picked && alive.current) {
        setClip({ ...picked, url: null })
        setSendFailed(false)
      }
    } catch (e) {
      if (alive.current) setError(e.code === 'VIDEO_TOO_LONG' ? TOO_LONG : OPEN_FAILED)
    }
    if (alive.current) setPicking(false)
  }

  const discard = (message = null) => {
    setClip(null)
    setElapsed(0)
    setReady(false) // 카메라를 새로 켠다
    resetZoom(1)
    setSendFailed(false)
    setError(message)
  }

  const send = async () => {
    setError(null)
    setSendFailed(false)
    setProgress(0)
    let { url } = clip
    try {
      let saved
      if (url) {
        // 앞서 올리기는 됐는데 저장만 실패했다. 저장도 됐는데 응답만 못 받았으면 또 저장하지 않는다
        setProgress(1)
        saved = await findClip(url)
      } else {
        uploading.current = new AbortController()
        url = await uploadVideo(clip.uri, { onProgress: setProgress, signal: uploading.current.signal })
        uploading.current = null
        setClip({ ...clip, url })
        setProgress(1)
      }
      saved ??= await saveClip(url, clip.seconds)
      if (alive.current) onSaved(saved)
      return
    } catch (e) {
      uploading.current = null
      if (!alive.current) return
      if (e.code !== 'CANCELED') {
        if (e.code === 'INVALID_VIDEO_URL') setClip({ ...clip, url: null })
        setError(`올리지 못했어요. 영상은 그대로 있어요\n${SEND_ERRORS[e.code] ?? authErrorMessage(e)}`)
        setSendFailed(true)
      }
    }
    setProgress(null)
  }

  // 녹화 중이면 멈추고, 올리는 중이면 올리기만 멈춘다. 저장하는 잠깐과 앨범을 여는 동안은 기다린다
  const back = () => {
    if (recording) stop()
    else if (sending) uploading.current?.abort()
    else if (picking) return
    else if (clip) setAsking(true)
    else onClose()
  }

  const percent = Math.round((progress ?? 0) * 100)
  const noCamera = broken || access?.camera === false
  const canRecord = access?.camera && ready && !broken && !picking

  let stage
  if (clip) {
    stage = (
      <>
        <ClipPreview key={clip.uri} uri={clip.uri} paused={sending || asking} onLength={(seconds) => setClip((now) => now && { ...now, seconds: clipSeconds(seconds) })} onFail={() => !sending && discard(OPEN_FAILED)} />
        {sending && (
          <View style={styles.cover} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}>
            <Text style={styles.percent}>{progress < 1 ? `${percent}%` : '저장하는 중'}</Text>
            <View style={styles.track}>
              <View style={[styles.bar, { width: `${percent}%` }]} />
            </View>
            {/* 멈추기가 사라져도 위 글씨가 움직이지 않게 자리는 남긴다 */}
            <Pressable onPress={() => uploading.current?.abort()} disabled={progress === 1} hitSlop={12} accessibilityRole="button" accessibilityLabel="올리기 멈추기" style={progress === 1 && styles.hidden}>
              <Text style={styles.stopText}>멈추기</Text>
            </Pressable>
          </View>
        )}
      </>
    )
  } else if (noCamera) {
    stage = (
      <View style={styles.message}>
        <Text style={styles.messageTitle}>{broken ? '카메라를 켜지 못했어요' : '카메라 권한이 꺼져 있어요'}</Text>
        <Text style={styles.messageText}>{broken ? '화면을 닫았다가 다시 열거나, 앨범에서 골라 주세요' : '설정에서 켜거나, 앨범에서 골라 주세요'}</Text>
        {!broken && (
          <Pressable onPress={() => Linking.openSettings()} accessibilityRole="button" style={({ pressed }) => [styles.settings, pressed && styles.pressed]}>
            <Text style={styles.settingsText}>설정 열기</Text>
          </Pressable>
        )}
      </View>
    )
  } else {
    stage = (
      <>
        {access && (
          <CameraView ref={camera} style={styles.camera} mode="video" facing={facing} selectedLens={LENS} zoom={zoomValue(zoom)} mute={!access.mic} videoQuality="720p" onCameraReady={() => setReady(true)} onMountError={() => setBroken(true)} onRecordingProgress={tick} />
        )}
        <View style={StyleSheet.absoluteFill} collapsable={false} onTouchStart={pinchMove} onTouchMove={pinchMove} onTouchEnd={pinchMove} onTouchCancel={pinchMove} />
        {!ready && (
          <View style={styles.message} pointerEvents="none">
            <ActivityIndicator color={colors.white} />
          </View>
        )}
        {ready && pinching && (
          <View style={styles.zoomLabel} pointerEvents="none">
            <Text style={styles.zoomText} allowFontScaling={false}>
              {zoomText(zoom)}
            </Text>
          </View>
        )}
        {ready && <ZoomButtons zoom={zoom} onPick={resetZoom} />}
      </>
    )
  }

  const left = Math.max(1, Math.ceil(MAX_SECONDS - elapsed)) // 녹화 중 남은 시간
  const muted = mode === 'READY' && access?.camera && !access.mic
  return (
    <Modal visible animationType="slide" statusBarTranslucent onRequestClose={back}>
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 18) }]}>
        <View style={styles.header}>
          <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="닫기" style={styles.close}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={1.8} strokeLinecap="round">
              <Path d="M6 6l12 12M18 6L6 18" />
            </Svg>
          </Pressable>
          <View style={styles.status}>
            {recording && <Blink />}
            <Text style={styles.statusText}>{clip ? `DONE · ${clip.seconds.toFixed(1)}초` : STATUS[mode]}</Text>
          </View>
          <View style={styles.close} />
        </View>

        <View style={styles.stage}>{stage}</View>

        {/* 안내와 오류가 같은 높이를 써서 상태가 바뀌어도 화면이 움직이지 않는다 */}
        <View style={styles.guide}>
          {recording ? (
            <View style={styles.left} accessible accessibilityLabel={`남은 시간 ${left}초`}>
              <Text style={styles.leftText} maxFontSizeMultiplier={1.2}>
                {left}초
              </Text>
            </View>
          ) : error ? (
            <Text style={[styles.guideText, styles.error]} accessibilityRole="alert" maxFontSizeMultiplier={1.2}>
              {error}
            </Text>
          ) : muted ? (
            <Pressable onPress={() => Linking.openSettings()} hitSlop={8} accessibilityRole="button">
              <Text style={styles.guideText} maxFontSizeMultiplier={1.2}>
                마이크 권한이 꺼져 있어 소리 없이 찍혀요{'\n'}
                <Text style={styles.link}>설정에서 켜기</Text>
              </Text>
            </Pressable>
          ) : (
            <Text style={styles.guideText} maxFontSizeMultiplier={1.2}>
              {mode === 'READY' && noCamera ? '' : GUIDE[mode]}
            </Text>
          )}
        </View>

        <View style={styles.controls}>
          {mode === 'READY' && <SideButton label="앨범" disabled={picking} onPress={pick} />}
          {mode === 'RECORDING' && <View style={styles.side} />}
          {mode === 'DONE' && <SideButton label="다시 찍기" disabled={sending} onPress={() => discard()} />}
          <RecordButton
            mode={mode}
            ratio={recording ? elapsed / MAX_SECONDS : 0}
            label={{ READY: '녹화 시작', RECORDING: '녹화 멈추기', DONE: sendFailed ? '다시\n보내기' : '올리기' }[mode]}
            disabled={mode === 'READY' && !canRecord}
            busy={sending || picking}
            onPress={{ READY: record, RECORDING: stop, DONE: send }[mode]}
          />
          {mode === 'READY' && access?.camera && !broken ? (
            <SideButton label="앞뒤 카메라 바꾸기" disabled={!canRecord} onPress={flip}>
              <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M4 11a8 8 0 0 1 14-4.5L20 8.5M20 4v4.5h-4.5M20 13a8 8 0 0 1-14 4.5L4 15.5M4 20v-4.5h4.5" />
              </Svg>
            </SideButton>
          ) : (
            <View style={styles.side} />
          )}
        </View>
      </View>
      <ConfirmDialogModal
        visible={asking}
        title="이 영상을 버릴까요?"
        message="아직 올리지 않았어요"
        confirmLabel="버리기"
        cancelLabel="계속하기"
        destructive
        onCancel={() => setAsking(false)}
        onConfirm={onClose}
      />
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.text },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusText: { fontSize: 11, color: colors.white },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.heart },
  stage: { flex: 1, marginTop: 4, marginHorizontal: 16, borderRadius: 24, overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.08)' },
  camera: { flex: 1 },
  zoomLabel: { position: 'absolute', bottom: 60, alignSelf: 'center', minWidth: 52, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, backgroundColor: 'rgba(26, 26, 26, 0.6)' },
  zooms: { position: 'absolute', left: 0, right: 0, bottom: 14, flexDirection: 'row', justifyContent: 'center', gap: 8 },
  zoom: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(26, 26, 26, 0.5)' },
  zoomOn: { backgroundColor: colors.white },
  zoomText: { fontSize: 12, color: colors.white },
  zoomTextOn: { color: colors.text },
  message: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  messageTitle: { fontSize: 16, lineHeight: 23, color: colors.white, textAlign: 'center' },
  messageText: { marginTop: 6, fontSize: 12, lineHeight: 19, color: colors.faint, textAlign: 'center' },
  settings: { marginTop: 18, minHeight: 44, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 22, backgroundColor: colors.white },
  settingsText: { fontSize: 14, color: colors.text },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: 'rgba(26, 26, 26, 0.6)' },
  percent: { fontSize: 15, color: colors.white },
  track: { width: '64%', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.4)' },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.white },
  stopText: { fontSize: 12, color: colors.white, textDecorationLine: 'underline' },
  hidden: { opacity: 0 },
  guide: { height: 68, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  guideText: { fontSize: 13, lineHeight: 20, color: colors.border, textAlign: 'center' },
  // 자릿수가 바뀌어도 알약 크기는 그대로다
  left: { minWidth: 64, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, backgroundColor: 'rgba(255, 255, 255, 0.14)' },
  leftText: { fontSize: 14, color: colors.white },
  error: { color: colors.heart },
  link: { color: colors.white, textDecorationLine: 'underline' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 32 },
  side: { width: 72, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  sideText: { fontSize: 13, color: colors.white },
  off: { opacity: 0.35 },
  pressed: { opacity: 0.8 },
})
