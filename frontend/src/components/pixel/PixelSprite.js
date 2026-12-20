import { Canvas, FilterMode, Image, MipmapMode } from '@shopify/react-native-skia'
import { usePixelImage } from '../../pixel/useComposedImage.js'
import { useRepaintingCanvasRef } from './repaint.js'

const NEAREST = { filter: FilterMode.Nearest, mipmap: MipmapMode.None }

/**
 * PNG 한 장을 size×size 칸 가운데에 픽셀 그대로 키워서 그린다 (가구 미리보기 등).
 * 칸에 들어가는 가장 큰 정수 배율을 쓰고, 그림이 칸보다 크면 칸에 맞게 줄인다.
 * @param {string} props.cacheKey 그림을 구분하는 키 (같은 키 = 같은 그림)
 * @param {number} props.source   require()로 불러온 PNG
 * @param {number} props.size     칸 크기(dp)
 */
export default function PixelSprite({ cacheKey, source, size }) {
  const image = usePixelImage(`sprite|${cacheKey}`, source ? [source] : [], ([layer]) => layer)
  return <FittedImage image={image} size={size} />
}

/**
 * Skia 이미지를 size×size 칸 가운데에 픽셀 그대로 키워서 그린다. 이미지가 없으면 빈 칸.
 * 캔버스는 그림이 준비되기 전부터 띄워 둔다. 그림이 준비된 뒤에 캔버스를 새로 만들면
 * 목록 안에서 다음 화면 갱신(누르기 등) 전까지 안 그려지는 일이 있어서다.
 */
export function FittedImage({ image, size }) {
  const ref = useRepaintingCanvasRef()
  if (!image) return <Canvas ref={ref} style={{ width: size, height: size }} />

  const w = image.width()
  const h = image.height()
  const fit = size / Math.max(w, h)
  const scale = fit >= 1 ? Math.floor(fit) : fit
  const dw = w * scale
  const dh = h * scale

  return (
    <Canvas ref={ref} style={{ width: size, height: size }}>
      <Image image={image} x={(size - dw) / 2} y={(size - dh) / 2} width={dw} height={dh} fit="fill" sampling={NEAREST} />
    </Canvas>
  )
}
