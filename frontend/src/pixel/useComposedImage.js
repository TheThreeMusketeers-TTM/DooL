// 스프라이트 PNG를 읽어 합성한 결과를 Skia 이미지로 만들고, 같은 조합은 다시 쓰도록 캐시한다.

import { useEffect, useState } from 'react'
import { AlphaType, ColorType, Skia, loadData } from '@shopify/react-native-skia'
import { composeLayers } from './compose.js'

// 같은 착용 조합을 최대 몇 개까지 기억할지. 넘치면 가장 오래 안 쓴 것부터 버린다.
// 꾸미기 화면은 아이템 칸마다 색별 그림을 만들어서 넉넉히 둔다 (한 장이 아주 작다)
const MAX_COMPOSED = 256

const pixelCache = new Map() // 스프라이트 모듈 → Promise<{ data, width, height }>
const composedCache = new Map() // 조합 키 → Promise<SkImage>
const readyImages = new Map() // 조합 키 → SkImage (이미 만든 건 첫 렌더부터 바로 그리기 위해)

function rgbaInfo(width, height) {
  return { width, height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul }
}

function loadPixels(source) {
  if (!pixelCache.has(source)) {
    // 네이티브 함수라 Skia.Image에서 떼어 넘기면 안 된다 (this가 빠져서 실패한다)
    const promise = loadData(source, (data) => Skia.Image.MakeImageFromEncoded(data)).then((image) => {
      if (!image) throw new Error('스프라이트를 읽지 못했습니다')
      const width = image.width()
      const height = image.height()
      const data = image.readPixels(0, 0, rgbaInfo(width, height))
      if (!data) throw new Error('스프라이트 픽셀을 읽지 못했습니다')
      return { data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength), width, height }
    })
    promise.catch(() => pixelCache.delete(source)) // 실패하면 다음에 다시 시도
    pixelCache.set(source, promise)
  }
  return pixelCache.get(source)
}

function remember(key, image) {
  readyImages.delete(key)
  readyImages.set(key, image)
  while (readyImages.size > MAX_COMPOSED) {
    const oldest = readyImages.keys().next().value
    readyImages.delete(oldest)
    composedCache.delete(oldest)
  }
}

function buildImage(key, sources, build) {
  if (!composedCache.has(key)) {
    const promise = Promise.all(sources.map(loadPixels)).then((layers) => {
      const { data, width, height } = build(layers)
      const image = Skia.Image.MakeImage(rgbaInfo(width, height), Skia.Data.fromBytes(data), width * 4)
      if (!image) throw new Error('합성 이미지를 만들지 못했습니다')
      remember(key, image)
      return image
    })
    promise.catch(() => composedCache.delete(key))
    composedCache.set(key, promise)
  }
  return composedCache.get(key)
}

/**
 * 스프라이트 픽셀을 읽어 build로 새 픽셀을 만들고, 그 결과를 Skia 이미지로 돌려준다. 준비될 때까지 null.
 * 같은 key는 한 번만 만들고 다시 쓴다.
 * @param {string} key 결과를 구분하는 문자열 (같은 키 = 같은 결과)
 * @param {Array} sources 스프라이트 모듈(require 결과) 목록
 * @param {(layers: Array<{data, width, height}>) => {data, width, height}} build 픽셀을 만드는 함수 (캐시에 없을 때만 부른다)
 */
export function usePixelImage(key, sources, build) {
  // 이미지를 어느 조합 것인지와 함께 저장한다. 조합이 바뀐 직후 렌더에서 이전 이미지를 그리지 않기 위해서다.
  const [state, setState] = useState(() => ({ key, image: readyImages.get(key) ?? null }))

  useEffect(() => {
    const ready = readyImages.get(key)
    if (ready) {
      remember(key, ready)
      setState({ key, image: ready })
      return undefined
    }

    // 그릴 그림이 없으면 (아직 그림이 없는 아이템 등) 만들지 않는다
    if (sources.length === 0) return undefined

    let alive = true
    buildImage(key, sources, build)
      .then((next) => alive && setState({ key, image: next }))
      .catch((err) => console.warn(`[pixel] ${key}: ${err.message}`))
    return () => {
      alive = false
    }
    // sources·build는 key에 모두 담겨 있으므로 key만 본다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (state.key === key) return state.image
  return readyImages.get(key) ?? null
}

/**
 * 레이어를 합성한 Skia 이미지를 돌려준다. 처음 만드는 조합은 준비될 때까지 null.
 * @param {string} key 조합을 구분하는 문자열 (같은 키 = 같은 결과)
 * @param {Array} sources 아래 → 위 순서의 스프라이트 모듈(require 결과)
 * @param {number} width 스프라이트 가로 크기
 * @param {number} height 스프라이트 세로 크기
 * @param {() => Map|null} makeSwapTable 기준색 치환표를 만드는 함수 (캐시에 없을 때만 부른다)
 */
export function useComposedImage(key, sources, width, height, makeSwapTable) {
  return usePixelImage(key, sources, (layers) => ({
    data: composeLayers(layers, width, height, makeSwapTable()),
    width,
    height,
  }))
}
