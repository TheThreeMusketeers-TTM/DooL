import { createContext, useContext, useEffect } from 'react'
import { AppState } from 'react-native'
import { Canvas, useCanvasRef } from '@shopify/react-native-skia'

// 화면이 다시 보일 때 도트 캔버스를 다시 그리게 하는 신호.
// 꾸미기 화면처럼 탭을 바꿀 때 캔버스가 숨겨졌다 보이거나 자리가 옮겨지면, Skia가 화면을 누르기 전까지
// 다시 그리지 않아 비어 보이는 일이 있다. 그럴 때 이 값을 올리면 아래 훅을 쓰는 캔버스가 모두 한 번 다시 그린다.
export const RepaintContext = createContext(0)

/**
 * 캔버스 ref. 처음 띄울 때와 RepaintContext 값이 바뀔 때, 자리가 잡힌 다음 프레임에 한 번 다시 그린다.
 * 앱을 나갔다 돌아올 때도 다시 그린다 (안드로이드에서 창(Modal) 안의 캔버스가 빈 채로 남는다).
 * <Canvas ref={ref}>로 붙인다.
 */
export function useRepaintingCanvasRef() {
  const ref = useCanvasRef()
  const tick = useContext(RepaintContext)
  useEffect(() => {
    const id = requestAnimationFrame(() => ref.current?.redraw())
    return () => cancelAnimationFrame(id)
  }, [tick, ref])
  useEffect(() => {
    let timer
    const sub = AppState.addEventListener('change', (state) => {
      clearTimeout(timer)
      // 돌아온 직후에는 그릴 화면이 아직 없어서 잠깐 기다린다
      if (state === 'active') timer = setTimeout(() => ref.current?.redraw(), 300)
    })
    return () => {
      clearTimeout(timer)
      sub.remove()
    }
  }, [ref])
  return ref
}

/** 위 훅을 붙인 Canvas. 장면을 직접 그리는 화면은 Canvas 대신 이걸 쓴다 */
export function RepaintingCanvas(props) {
  const ref = useRepaintingCanvasRef()
  return <Canvas ref={ref} {...props} />
}
