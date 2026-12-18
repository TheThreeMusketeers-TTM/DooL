# 픽셀 캐릭터 · 펫 컴포넌트

캐릭터가 나오는 모든 화면(홈, 꾸미기, 공부방, 온보딩)은 이 컴포넌트를 가져다 쓴다.

```jsx
import { PixelCharacter, PixelPet } from '../components/pixel'

<PixelCharacter
  parts={{ body: 'FEMALE', hair: 'BOB', outfit: 'TEE_FEMALE' }}
  colors={{ skinColor: '#FFD6B0', hairColor: '#794B36', outfitColor: '#7FB3FF' }}
  scale={4}
/>

<PixelPet pet="PENG" scale={4} />
```

## PixelCharacter

| props | 내용 |
|---|---|
| `parts` | 레이어별 아이템 키. `body` · `shoes` · `bottom` · `outfit` · `hair` · `accessory`. 없는 레이어는 빼거나 `null` |
| `colors` | `{ skinColor, hairColor, outfitColor }` (`#RRGGBB`). 빠진 값은 `palette.js`의 `DEFAULT_COLORS` |
| `scale` | 배율. 1이면 24×32. 정수를 쓰면 픽셀 크기가 고르게 나온다 |
| `style` | 바깥 스타일 (선택) |

- 레이어는 `body` → `shoes` → `bottom` → `outfit` → `hair` → `accessory` 순서로 겹친다. `parts`에 쓴 순서는 상관없다
- 원피스(`outfit`이 `DRESS_`로 시작)를 입으면 `bottom`은 그리지 않는다
- 스프라이트의 기준색(헤어 마젠타, 의상 노랑, 피부)만 사용자 색으로 바뀌고, 그림자·하이라이트는 자동 계산된다
- 서버에서 받은 착용 정보를 그대로 `parts`와 `colors`로 나눠 넘기면 된다

## PixelPet

| props | 내용 |
|---|---|
| `pet` | `PENG` · `HAM` · `OTTER` · `REDPANDA` · `HEDGEHOG` · `CAPY` |
| `scale` | 배율. 1이면 20×20 |
| `style` | 바깥 스타일 (선택) |

펫은 색을 바꾸지 않는다.

## 동작 방식

- Skia(`@shopify/react-native-skia`)로 PNG 픽셀을 읽어 JS에서 합성하고, nearest 방식으로 확대해서 그린다
- 같은 착용 조합(아이템 + 색)은 한 번만 합성하고 결과를 다시 쓴다. 한 화면에 같은 캐릭터가 여러 번 나와도 합성은 한 번이다
- 처음 보는 조합은 합성이 끝날 때까지 빈 자리(같은 크기)만 차지한다

## 스프라이트를 추가할 때

1. `src/assets/sprites/<레이어>/<이름>.png`에 PNG를 넣는다 (규칙은 `src/assets/sprites/README.md`)
2. `src/pixel/sprites.js`에 `require` 한 줄을 추가한다. Metro는 고정 경로만 번들에 넣을 수 있어서 자동으로 찾지 못한다
