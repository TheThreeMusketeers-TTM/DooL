import { Canvas, FilterMode, Image, MipmapMode } from '@shopify/react-native-skia'
import { useRepaintingCanvasRef } from './repaint.js'

// 확대할 때 픽셀을 그대로 키운다 (부드럽게 보간하면 도트가 뭉개진다)
const NEAREST = { filter: FilterMode.Nearest, mipmap: MipmapMode.None }

// 합성된 스프라이트 이미지를 scale배로 그린다. 이미지가 준비되기 전에도 자리는 차지한다.
// 캔버스는 그림이 준비되기 전부터 띄워 둔다 (준비된 뒤에 캔버스를 새로 만들면 바로 안 그려지는 일이 있다)
export default function PixelCanvas({ image, width, height, scale, style }) {
  const size = { width: width * scale, height: height * scale }
  const ref = useRepaintingCanvasRef()

  if (!image) return <Canvas ref={ref} style={[size, style]} />

  return (
    <Canvas ref={ref} style={[size, style]}>
      <Image image={image} x={0} y={0} width={size.width} height={size.height} fit="fill" sampling={NEAREST} />
    </Canvas>
  )
}
