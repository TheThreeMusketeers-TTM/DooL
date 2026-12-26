import { Image, StyleSheet, View } from 'react-native'
import Svg, { Rect } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { BOOKSHELF_COLORS, getBookPalette, getBookSticker } from './qnaBookshelfData.js'

const STICKER_GRIDS = {
  heart: [
    '.........',
    '.##...##.',
    '####.####',
    '#########',
    '#########',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....',
  ],
  star: [
    '....#....',
    '....#....',
    '...###...',
    '#########',
    '.#######.',
    '..#####..',
    '.###.###.',
    '.##...##.',
    '.........',
  ],
  clover: [
    '..##.##..',
    '.#######.',
    '..##.##..',
    '.##.#.##.',
    '.#######.',
    '..##.##..',
    '....#....',
    '...#.....',
    '..##.....',
  ],
  flower: [
    '...###...',
    '..#####..',
    '.##.#.##.',
    '###...###',
    '.##.#.##.',
    '..#####..',
    '...###...',
    '....#....',
    '...###...',
  ],
  moon: [
    '....###..',
    '..#####..',
    '.####....',
    '.###.....',
    '.###.....',
    '.####....',
    '..#####..',
    '....###..',
    '.........',
  ],
  crown: [
    '.........',
    '.#..#..#.',
    '.##.#.##.',
    '.#######.',
    '.#######.',
    '.#######.',
    '..#####..',
    '.........',
    '.........',
  ],
  ribbon: [
    '.........',
    '.##...##.',
    '###.#.###',
    '#########',
    '###.#.###',
    '.##.#.##.',
    '...#.#...',
    '..#...#..',
    '.........',
  ],
  paw: [
    '.##...##.',
    '.##...##.',
    '.........',
    '#..###..#',
    '#.##.##.#',
    '..#####..',
    '..#####..',
    '...###...',
    '.........',
  ],
}

export function BookStickerIcon({ name, color = '#FFFFFF', size = 20 }) {
  const grid = STICKER_GRIDS[name] ?? STICKER_GRIDS.heart
  const rects = []
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] === '#') {
        rects.push(<Rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={color} />)
      }
    }
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 9 9">
      {rects}
    </Svg>
  )
}

/**
 * 도트 양장본 책 표지 미리보기 컴포넌트 (DL-78, 추후 DL-79 표지 꾸미기에서도 재사용).
 * - 왼쪽 책등(spine), 오른쪽/하단 종이 페이지 단면, 책갈피 리본, 표지 사진·도트 스티커·연도를 표현한다.
 */
export default function BookCoverPreview({ book, size = 'shelf' }) {
  const palette = getBookPalette(book?.coverColor)
  const sticker = getBookSticker(book?.sticker)
  const isCompact = size === 'compact'
  const isLarge = size === 'large'

  const width = isLarge ? 148 : isCompact ? 88 : 114
  const height = isLarge ? 196 : isCompact ? 118 : 152
  const spineWidth = isLarge ? 18 : isCompact ? 10 : 14
  const photoHeight = isLarge ? 86 : isCompact ? 46 : 64
  const yearFontSize = isLarge ? 15 : isCompact ? 10.5 : 13
  const titleFontSize = isLarge ? 10.5 : isCompact ? 7.8 : 9

  return (
    <View style={[styles.wrap, { width: width + 5, height: height + (isCompact ? 7 : 10) }]}>
      {/* 책갈피 리본 (아래로 살짝 삐져나옴) */}
      <View
        style={[
          styles.ribbon,
          {
            backgroundColor: palette.ribbon,
            right: isLarge ? 26 : isCompact ? 14 : 20,
            bottom: 0,
            width: isLarge ? 14 : isCompact ? 9 : 11,
            height: isLarge ? 18 : isCompact ? 11 : 14,
          },
        ]}
      />

      {/* 오른쪽 종이 단면 */}
      <View
        style={[
          styles.pageEdgeRight,
          {
            width,
            height: height - 6,
            left: isCompact ? 4 : 5,
            top: 3,
          },
        ]}
      />

      {/* 본체 양장 표지 */}
      <View
        style={[
          styles.cover,
          {
            width,
            height,
            backgroundColor: palette.cover,
            borderColor: palette.spine,
          },
        ]}
      >
        {/* 왼쪽 책등 */}
        <View style={[styles.spine, { width: spineWidth, backgroundColor: palette.spine }]}>
          <View style={styles.spineHighlight} />
          <View style={styles.spineBandTop} />
          <View style={styles.spineBandBottom} />
        </View>

        {/* 표지 전면 콘텐츠 */}
        <View style={[styles.face, isCompact && styles.faceCompact]}>
          {/* 상단 연도 + 스티커 */}
          <View style={styles.topMeta}>
            <Text style={[styles.yearText, { color: palette.text, fontSize: yearFontSize }]}>
              {book?.year}
            </Text>
            {sticker ? (
              <View style={[styles.stickerPill, isCompact && styles.stickerPillCompact]}>
                <BookStickerIcon
                  name={sticker.key}
                  color={sticker.color}
                  size={isLarge ? 16 : isCompact ? 10 : 13}
                />
              </View>
            ) : null}
          </View>

          {/* 중앙 대표 사진 프레임 (사진 없으면 도트 스티커 프레임) */}
          <View
            style={[
              styles.photoFrame,
              {
                height: photoHeight,
                backgroundColor: palette.accent,
                padding: isCompact ? 2 : 3,
              },
            ]}
          >
            {book?.coverPhotoUrl ? (
              <Image
                source={{ uri: book.coverPhotoUrl }}
                style={styles.photoImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.photoPlaceholder}>
                <BookStickerIcon
                  name={sticker?.key ?? 'heart'}
                  color={palette.cover}
                  size={isLarge ? 30 : isCompact ? 18 : 24}
                />
              </View>
            )}
          </View>

          {/* 하단 책 제목 라벨 */}
          <View style={[styles.titlePlate, isCompact && styles.titlePlateCompact, { backgroundColor: palette.accent }]}>
            <Text
              style={[styles.bookTitle, { fontSize: titleFontSize, lineHeight: isCompact ? 10 : 13 }]}
              numberOfLines={2}
            >
              {book?.title || `${book?.year} 문답`}
            </Text>
          </View>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
  },
  ribbon: {
    position: 'absolute',
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  pageEdgeRight: {
    position: 'absolute',
    backgroundColor: BOOKSHELF_COLORS.paperEdge,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BOOKSHELF_COLORS.paperLine,
  },
  cover: {
    flexDirection: 'row',
    borderRadius: 9,
    borderWidth: 1.5,
    overflow: 'hidden',
    shadowColor: '#3E2D1A',
    shadowOpacity: 0.16,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  spine: {
    height: '100%',
    position: 'relative',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  spineHighlight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  spineBandTop: {
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    marginHorizontal: 2,
    borderRadius: 1,
  },
  spineBandBottom: {
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    marginHorizontal: 2,
    borderRadius: 1,
  },
  face: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
    justifyContent: 'space-between',
    gap: 6,
  },
  faceCompact: {
    paddingVertical: 6,
    paddingHorizontal: 6,
    gap: 4,
  },
  topMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  yearText: {
    letterSpacing: 0.6,
  },
  stickerPill: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickerPillCompact: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  photoFrame: {
    width: '100%',
    borderRadius: 7,
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
    borderRadius: 4,
  },
  photoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titlePlate: {
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 5,
    alignItems: 'center',
  },
  titlePlateCompact: {
    borderRadius: 4,
    paddingVertical: 3,
    paddingHorizontal: 3,
  },
  bookTitle: {
    color: '#342C4A',
    textAlign: 'center',
    lineHeight: 13,
  },
})
