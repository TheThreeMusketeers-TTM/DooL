import { useEffect, useRef, useState } from 'react'
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { TRAVEL_COLORS } from './travelMock.js'

const MIN_SCALE = 1
const MAX_SCALE = 4
const DOUBLE_TAP_MS = 280
const SWIPE_THRESHOLD = 56

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function getTouchDistance(t1, t2) {
  const dx = t1.pageX - t2.pageX
  const dy = t1.pageY - t2.pageY
  return Math.hypot(dx, dy)
}

/**
 * 여행 사진 전체 화면 뷰어 (DL-64).
 * - 스테이지 View의 네이티브 멀티터치 이벤트(onTouchStart/Move/End)를 직접 처리해
 *   Android/iOS 양쪽에서 두 손가락 핀치 확대·축소(1x~4x), 확대 상태 드래그(팬),
 *   더블탭 줌(1x↔2.5x), 1x 좌우 스와이프 넘기기가 모두 자연스럽게 동작한다.
 */
export default function PhotoViewerModal({
  visible,
  photos = [],
  initialIndex = 0,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const { width: screenWidth, height: screenHeight } = Dimensions.get('window')
  const stageHeight = Math.max(260, screenHeight - insets.top - insets.bottom - 180)

  const safePhotos = Array.isArray(photos) ? photos : []
  const [currentIndex, setCurrentIndex] = useState(0)
  const [scaleLabel, setScaleLabel] = useState(1)
  const [failedMap, setFailedMap] = useState({})

  const scaleAnim = useRef(new Animated.Value(1)).current
  const translateXAnim = useRef(new Animated.Value(0)).current
  const translateYAnim = useRef(new Animated.Value(0)).current

  const scaleRef = useRef(1)
  const txRef = useRef(0)
  const tyRef = useRef(0)

  // 멀티터치 상태 (핀치 / 팬 / 스와이프 / 더블탭)
  const gestureRef = useRef({
    mode: 'idle', // 'idle' | 'single' | 'pinch'
    startX: 0,
    startY: 0,
    startTx: 0,
    startTy: 0,
    moved: false,
    pinchStartDist: 0,
    pinchStartScale: 1,
    pinchStartMidX: 0,
    pinchStartMidY: 0,
    lastTapAt: 0,
  })

  const clampOffset = (tx, ty, nextScale) => {
    const maxTx = ((nextScale - 1) * screenWidth) / 2
    const maxTy = ((nextScale - 1) * stageHeight) / 2
    return {
      tx: clamp(tx, -maxTx, maxTx),
      ty: clamp(ty, -maxTy, maxTy),
    }
  }

  const applyTransform = (nextScale, nextTx, nextTy, animate = false) => {
    const clampedScale = clamp(nextScale, MIN_SCALE, MAX_SCALE)
    const { tx, ty } = clampOffset(nextTx, nextTy, clampedScale)
    scaleRef.current = clampedScale
    txRef.current = tx
    tyRef.current = ty
    setScaleLabel(Number(clampedScale.toFixed(1)))

    if (animate) {
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: clampedScale, useNativeDriver: true, friction: 8, tension: 70 }),
        Animated.spring(translateXAnim, { toValue: tx, useNativeDriver: true, friction: 8, tension: 70 }),
        Animated.spring(translateYAnim, { toValue: ty, useNativeDriver: true, friction: 8, tension: 70 }),
      ]).start()
    } else {
      scaleAnim.setValue(clampedScale)
      translateXAnim.setValue(tx)
      translateYAnim.setValue(ty)
    }
  }

  const resetZoom = (animate = false) => {
    applyTransform(1, 0, 0, animate)
  }

  const goToIndex = (nextIdx) => {
    if (!safePhotos.length) return
    const bounded = clamp(nextIdx, 0, safePhotos.length - 1)
    setCurrentIndex(bounded)
    resetZoom(false)
  }

  useEffect(() => {
    if (!visible) return
    const start = clamp(initialIndex, 0, Math.max(0, safePhotos.length - 1))
    setCurrentIndex(start)
    setFailedMap({})
    resetZoom(false)
    gestureRef.current.mode = 'idle'
    gestureRef.current.lastTapAt = 0
  }, [visible, initialIndex, safePhotos.length])

  const beginPinch = (t1, t2) => {
    const g = gestureRef.current
    g.mode = 'pinch'
    g.moved = true
    g.pinchStartDist = Math.max(10, getTouchDistance(t1, t2))
    g.pinchStartScale = scaleRef.current
    g.pinchStartMidX = (t1.pageX + t2.pageX) / 2
    g.pinchStartMidY = (t1.pageY + t2.pageY) / 2
    g.startTx = txRef.current
    g.startTy = tyRef.current
  }

  const handleTouchStart = (evt) => {
    const touches = evt.nativeEvent.touches || []
    const g = gestureRef.current

    if (touches.length >= 2) {
      beginPinch(touches[0], touches[1])
      return
    }
    if (touches.length === 1) {
      g.mode = 'single'
      g.moved = false
      g.startX = touches[0].pageX
      g.startY = touches[0].pageY
      g.startTx = txRef.current
      g.startTy = tyRef.current
    }
  }

  const handleTouchMove = (evt) => {
    const touches = evt.nativeEvent.touches || []
    const g = gestureRef.current

    // 두 손가락 핀치 확대·축소 + 중심 이동
    if (touches.length >= 2) {
      if (g.mode !== 'pinch') {
        beginPinch(touches[0], touches[1])
        return
      }
      const dist = getTouchDistance(touches[0], touches[1])
      const nextScale = clamp(g.pinchStartScale * (dist / g.pinchStartDist), MIN_SCALE, MAX_SCALE)
      const midX = (touches[0].pageX + touches[1].pageX) / 2
      const midY = (touches[0].pageY + touches[1].pageY) / 2
      const nextTx = g.startTx + (midX - g.pinchStartMidX)
      const nextTy = g.startTy + (midY - g.pinchStartMidY)
      applyTransform(nextScale, nextTx, nextTy, false)
      return
    }

    // 핀치 중 한 손가락을 먼저 떼면 남은 손가락으로 자연스럽게 이어서 팬
    if (touches.length === 1) {
      if (g.mode === 'pinch') {
        g.mode = 'single'
        g.moved = true
        g.startX = touches[0].pageX
        g.startY = touches[0].pageY
        g.startTx = txRef.current
        g.startTy = tyRef.current
        return
      }
      if (g.mode !== 'single') return

      const dx = touches[0].pageX - g.startX
      const dy = touches[0].pageY - g.startY
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
        g.moved = true
      }
      if (scaleRef.current > 1.02) {
        applyTransform(scaleRef.current, g.startTx + dx, g.startTy + dy, false)
      }
    }
  }

  const handleTouchEnd = (evt) => {
    const remaining = evt.nativeEvent.touches || []
    const changed = evt.nativeEvent.changedTouches || []
    const g = gestureRef.current

    // 아직 두 손가락 이상 남아 있으면 핀치 유지
    if (remaining.length >= 2) {
      beginPinch(remaining[0], remaining[1])
      return
    }

    // 한 손가락만 남았으면 팬 기준점만 재설정해 튕김 방지
    if (remaining.length === 1) {
      g.mode = 'single'
      g.moved = true
      g.startX = remaining[0].pageX
      g.startY = remaining[0].pageY
      g.startTx = txRef.current
      g.startTy = tyRef.current
      return
    }

    // 모든 손가락이 떨어졌을 때
    const endedMode = g.mode
    const wasMoved = g.moved
    g.mode = 'idle'

    if (endedMode === 'pinch') {
      if (scaleRef.current < 1.06) resetZoom(true)
      return
    }

    const endTouch = changed[0]
    if (endedMode === 'single' && endTouch) {
      const dx = endTouch.pageX - g.startX
      const dy = endTouch.pageY - g.startY

      // 1배 상태에서 좌우 스와이프로 이전/다음 사진 전환
      if (scaleRef.current <= 1.02 && safePhotos.length > 1 && Math.abs(dx) > Math.abs(dy)) {
        if (dx <= -SWIPE_THRESHOLD && currentIndex < safePhotos.length - 1) {
          goToIndex(currentIndex + 1)
          return
        }
        if (dx >= SWIPE_THRESHOLD && currentIndex > 0) {
          goToIndex(currentIndex - 1)
          return
        }
      }

      // 움직임 없는 짧은 탭 → 더블탭 줌 (1x ↔ 2.5x)
      if (!wasMoved && Math.abs(dx) < 10 && Math.abs(dy) < 10) {
        const now = Date.now()
        if (now - g.lastTapAt <= DOUBLE_TAP_MS) {
          g.lastTapAt = 0
          if (scaleRef.current > 1.2) {
            resetZoom(true)
          } else {
            applyTransform(2.5, 0, 0, true)
          }
        } else {
          g.lastTapAt = now
        }
        return
      }
    }

    if (scaleRef.current < 1.06) {
      resetZoom(true)
    }
  }

  if (!visible || !safePhotos.length) return null

  const currentPhoto = safePhotos[clamp(currentIndex, 0, safePhotos.length - 1)]
  const hasMultiple = safePhotos.length > 1
  const isFailed = Boolean(failedMap[currentPhoto.id || currentPhoto.photoUrl])

  const handleZoomStep = (delta) => {
    const next = clamp(Number((scaleRef.current + delta).toFixed(1)), MIN_SCALE, MAX_SCALE)
    applyTransform(next, next <= 1 ? 0 : txRef.current, next <= 1 ? 0 : tyRef.current, true)
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        {/* 상단 바 */}
        <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
          <View style={styles.counterPill}>
            <Text style={styles.counterText}>
              {currentIndex + 1} / {safePhotos.length}
            </Text>
            <Text style={styles.scaleBadgeText}>{scaleLabel.toFixed(1)}x</Text>
          </View>

          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="사진 뷰어 닫기"
          >
            <Text style={styles.closeBtnText}>✕</Text>
          </Pressable>
        </View>

        {/* 중앙 멀티터치 확대/축소 스테이지 */}
        <View
          style={[styles.stage, { height: stageHeight }]}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
        >
          {isFailed ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>사진을 불러올 수 없어요</Text>
            </View>
          ) : (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.imageHolder,
                {
                  width: screenWidth,
                  height: stageHeight,
                  transform: [
                    { translateX: translateXAnim },
                    { translateY: translateYAnim },
                    { scale: scaleAnim },
                  ],
                },
              ]}
            >
              <Image
                source={{ uri: currentPhoto.photoUrl }}
                style={{ width: screenWidth, height: stageHeight }}
                resizeMode="contain"
                onError={() =>
                  setFailedMap((cur) => ({
                    ...cur,
                    [currentPhoto.id || currentPhoto.photoUrl]: true,
                  }))
                }
              />
            </Animated.View>
          )}
        </View>

        {/* 하단 줌·넘기기 컨트롤 및 썸네일 바 */}
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 14) + 8 }]}>
          <Text style={styles.gestureHint}>두 손가락으로 확대·축소하거나 두 번 탭해 보세요</Text>

          <View style={styles.controlRow}>
            {hasMultiple && (
              <Pressable
                onPress={() => goToIndex(currentIndex - 1)}
                disabled={currentIndex === 0}
                style={({ pressed }) => [
                  styles.ctrlBtn,
                  currentIndex === 0 && styles.disabled,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="이전 사진"
              >
                <Text style={styles.ctrlBtnText}>‹ 이전</Text>
              </Pressable>
            )}

            <View style={styles.zoomGroup}>
              <Pressable
                onPress={() => handleZoomStep(-0.5)}
                disabled={scaleLabel <= MIN_SCALE}
                style={({ pressed }) => [
                  styles.zoomBtn,
                  scaleLabel <= MIN_SCALE && styles.disabled,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="축소"
              >
                <Text style={styles.zoomBtnText}>−</Text>
              </Pressable>
              <Pressable
                onPress={() => resetZoom(true)}
                style={({ pressed }) => [styles.zoomResetBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="원래 크기로"
              >
                <Text style={styles.zoomResetText}>1x</Text>
              </Pressable>
              <Pressable
                onPress={() => handleZoomStep(0.5)}
                disabled={scaleLabel >= MAX_SCALE}
                style={({ pressed }) => [
                  styles.zoomBtn,
                  scaleLabel >= MAX_SCALE && styles.disabled,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="확대"
              >
                <Text style={styles.zoomBtnText}>+</Text>
              </Pressable>
            </View>

            {hasMultiple && (
              <Pressable
                onPress={() => goToIndex(currentIndex + 1)}
                disabled={currentIndex === safePhotos.length - 1}
                style={({ pressed }) => [
                  styles.ctrlBtn,
                  currentIndex === safePhotos.length - 1 && styles.disabled,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="다음 사진"
              >
                <Text style={styles.ctrlBtnText}>다음 ›</Text>
              </Pressable>
            )}
          </View>

          {hasMultiple && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbRow}
            >
              {safePhotos.map((item, idx) => {
                const active = idx === currentIndex
                return (
                  <Pressable
                    key={item.id || `${item.photoUrl}-${idx}`}
                    onPress={() => goToIndex(idx)}
                    style={[styles.thumbBtn, active && styles.thumbBtnActive]}
                    accessibilityRole="button"
                    accessibilityLabel={`${idx + 1}번 사진 보기`}
                  >
                    <Image source={{ uri: item.photoUrl }} style={styles.thumbImg} resizeMode="cover" />
                  </Pressable>
                )
              })}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 20, 0.96)',
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  counterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  counterText: {
    fontSize: 12,
    color: colors.white,
  },
  scaleBadgeText: {
    fontSize: 11,
    color: '#D8CEF9',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 15,
    color: colors.white,
  },
  stage: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  imageHolder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  errorText: {
    fontSize: 12,
    color: colors.white,
  },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 10,
    alignItems: 'center',
  },
  gestureHint: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.65)',
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  ctrlBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  ctrlBtnText: {
    fontSize: 11,
    color: colors.white,
  },
  zoomGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    overflow: 'hidden',
  },
  zoomBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  zoomBtnText: {
    fontSize: 14,
    color: colors.white,
  },
  zoomResetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  zoomResetText: {
    fontSize: 11,
    color: '#D8CEF9',
  },
  thumbRow: {
    gap: 6,
    paddingVertical: 2,
  },
  thumbBtn: {
    width: 44,
    height: 44,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    opacity: 0.65,
  },
  thumbBtnActive: {
    borderColor: TRAVEL_COLORS.primary,
    borderWidth: 2,
    opacity: 1,
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.78,
  },
})
