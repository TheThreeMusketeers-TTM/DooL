import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Rect } from 'react-native-svg'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import BookCoverEditorModal from './BookCoverEditorModal.js'
import BookCoverPreview from './BookCoverPreview.js'
import QnaBookReaderModal from './QnaBookReaderModal.js'
import { MYPAGE_COLORS } from './mypageMock.js'
import {
  BOOKSHELF_COLORS,
  calculateBookProgress,
  groupBooksIntoShelves,
  QNA_CATEGORY_LABELS,
  summarizeBookshelf,
} from './qnaBookshelfData.js'

const SHELF_CAPACITY = 3

// 책장 빈 칸을 아기자기하게 채워주는 도트 화분 장식 (12×12)
const POTTED_PLANT_GRID = [
  '.....##.....',
  '...#.###....',
  '..###.##.#..',
  '...######...',
  '....####....',
  '.....##.....',
  '..########..',
  '...######...',
  '...######...',
  '....####....',
  '....####....',
  '............',
]

function ShelfPlantProp() {
  const rects = []
  for (let y = 0; y < POTTED_PLANT_GRID.length; y++) {
    for (let x = 0; x < POTTED_PLANT_GRID[y].length; x++) {
      if (POTTED_PLANT_GRID[y][x] === '#') {
        const fill = y < 6 ? '#6CA992' : y === 6 ? '#D68C64' : '#B96E48'
        rects.push(<Rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />)
      }
    }
  }
  return (
    <View style={styles.propWrap}>
      <Svg width={44} height={44} viewBox="0 0 12 12">
        {rects}
      </Svg>
      <Text style={styles.propCaption}>새 해를 기다리는 자리</Text>
    </View>
  )
}

/**
 * 연간 1일 1문답 책장 화면 (DL-78, 5-2-1).
 * - 연도별 1일 1문답을 한 권의 양장본 책으로 묶어 나무 도트 책장에 진열한다.
 * - 책을 선택하면 책 요약 시트가 열려 표지 꾸미기/문답 열람(DL-79)으로 진입할 수 있다.
 */
export default function QnaBookshelfModal({
  visible,
  books = [],
  loading = false,
  error = null,
  onRetry,
  onLoadBookDetail,
  onUpdateBook,
  onPressReadBook,
  onPressCustomizeCover,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const [selectedBookId, setSelectedBookId] = useState(null)
  const [readingBookId, setReadingBookId] = useState(null)
  const [readingLoading, setReadingLoading] = useState(false)
  const [readingError, setReadingError] = useState(null)
  const [editingBookId, setEditingBookId] = useState(null)

  useEffect(() => {
    if (!visible) {
      setSelectedBookId(null)
      setReadingBookId(null)
      setReadingLoading(false)
      setReadingError(null)
      setEditingBookId(null)
    }
  }, [visible])

  const summary = useMemo(() => summarizeBookshelf(books), [books])
  // 기록 중인 책은 항상 올해 1권만 단독 하이라이트로 보여주고, 책장에는 지난 해 책들을 3권씩 진열한다
  const activeBook = useMemo(() => books.find((b) => b.status === 'ACTIVE') ?? null, [books])
  const activeProgress = activeBook ? calculateBookProgress(activeBook) : null
  const archivedBooks = useMemo(() => books.filter((b) => b.status !== 'ACTIVE'), [books])
  const shelves = useMemo(
    () => groupBooksIntoShelves(archivedBooks, SHELF_CAPACITY),
    [archivedBooks],
  )
  const selectedBook = useMemo(
    () => (selectedBookId ? books.find((b) => b.id === selectedBookId) ?? null : null),
    [books, selectedBookId],
  )
  const readingBook = useMemo(
    () => (readingBookId ? books.find((b) => b.id === readingBookId) ?? null : null),
    [books, readingBookId],
  )
  const editingBook = useMemo(
    () => (editingBookId ? books.find((b) => b.id === editingBookId) ?? null : null),
    [books, editingBookId],
  )
  const selectedProgress = selectedBook ? calculateBookProgress(selectedBook) : null

  const handleRequestClose = () => {
    if (editingBook) {
      setEditingBookId(null)
      return
    }
    if (readingBook) {
      setReadingBookId(null)
      return
    }
    if (selectedBook) {
      setSelectedBookId(null)
      return
    }
    onClose?.()
  }

  const loadDetailFor = async (book) => {
    if (!onLoadBookDetail || !book) return
    setReadingLoading(true)
    setReadingError(null)
    try {
      await onLoadBookDetail(book.year)
    } catch (e) {
      setReadingError(e?.userMessage || '문답 내용을 불러오지 못했어요.')
    } finally {
      setReadingLoading(false)
    }
  }

  const handleRead = (book) => {
    setSelectedBookId(null)
    if (onPressReadBook) {
      onPressReadBook(book)
      return
    }
    setReadingBookId(book.id)
    if (onLoadBookDetail) {
      loadDetailFor(book)
    }
  }

  const handleCustomize = (book) => {
    setSelectedBookId(null)
    if (onPressCustomizeCover) {
      onPressCustomizeCover(book)
      return
    }
    setEditingBookId(book.id)
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <View style={[styles.root, { paddingTop: insets.top }]}>
        {/* 상단 헤더 */}
        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="뒤로 가기"
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>1일 1문답 책장</Text>
            <Text style={styles.headerSub}>1년 서재 · 연도별 추억 모음</Text>
          </View>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{summary.totalBooks}권</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 20 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* 서재 요약 카드 */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryStat}>
              <Text style={styles.summaryLabel}>보관 중인 책</Text>
              <Text style={styles.summaryValue}>{summary.totalBooks}권</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryStat}>
              <Text style={styles.summaryLabel}>함께 채운 문답</Text>
              <Text style={[styles.summaryValue, styles.summaryValueAccent]}>
                {summary.totalAnswered}개
              </Text>
            </View>
          </View>

          {/* 올해 기록 중인 책 (항상 1권 단독 하이라이트) */}
          {activeBook && activeProgress ? (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>올해 기록 중인 책</Text>
                <View style={[styles.statusTag, styles.statusTagActive]}>
                  <Text style={[styles.statusTagText, styles.statusTagTextActive]}>
                    {activeBook.year}년 진행 중
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => setSelectedBookId(activeBook.id)}
                style={({ pressed }) => [styles.activeHeroCard, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`${activeBook.year}년 기록 중인 책 ${activeBook.title}`}
              >
                <BookCoverPreview book={activeBook} size="compact" />
                <View style={styles.activeHeroInfo}>
                  <Text style={styles.activeHeroTitle} numberOfLines={1}>
                    {activeBook.title}
                  </Text>
                  <Text style={styles.activeHeroSub} numberOfLines={2}>
                    {activeBook.subtitle}
                  </Text>

                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${activeProgress.percent}%` }]} />
                  </View>
                  <View style={styles.progressTextRow}>
                    <Text style={styles.progressCount}>
                      {activeProgress.completedCount} / {activeProgress.totalTarget} 문답
                    </Text>
                    <Text style={styles.progressPercent}>{activeProgress.percent}%</Text>
                  </View>
                </View>
              </Pressable>
            </View>
          ) : null}

          {/* 지난 해 문답 책장 (3권 × N단 나무 선반) */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                {books.length === 0 ? '나의 1년 서재' : '지난 해 문답 책장'}
              </Text>
              {books.length > 0 ? (
                <Text style={styles.sectionCount}>총 {archivedBooks.length}권 보관</Text>
              ) : null}
            </View>

            {books.length === 0 ? (
              <View style={styles.emptyShelf}>
                <View style={styles.emptyBookGhost}>
                  <Text style={styles.emptyBookGhostText}>?</Text>
                </View>
                <Text style={styles.emptyTitle}>아직 책장에 꽂힌 문답 책이 없어요</Text>
                <Text style={styles.emptySub}>
                  기록 탭에서 오늘의 1일 1문답에 둘이 함께 답하면{'\n'}
                  올해의 첫 번째 책이 책장에 꽂혀요!
                </Text>
              </View>
            ) : shelves.length === 0 ? (
              <View style={styles.emptyShelf}>
                <ShelfPlantProp />
                <Text style={styles.emptyTitle}>아직 지난 해 보관된 책이 없어요</Text>
                <Text style={styles.emptySub}>
                  올해가 지나면 {activeBook?.year ?? new Date().getFullYear()}년 책이 이곳 나무 책장에 꽂혀요!
                </Text>
              </View>
            ) : (
              <View style={styles.bookcase}>
                {shelves.map((row, rowIdx) => {
                  const emptySlots = Math.max(0, SHELF_CAPACITY - row.length)
                  return (
                    <View key={`shelf-${rowIdx}`} style={styles.shelfUnit}>
                      {/* 책 3권 진열 공간 */}
                      <View style={styles.shelfBooksRow}>
                        {row.map((book) => {
                          const progress = calculateBookProgress(book)
                          return (
                            <Pressable
                              key={book.id}
                              onPress={() => setSelectedBookId(book.id)}
                              style={({ pressed }) => [styles.bookSlot, pressed && styles.pressed]}
                              accessibilityRole="button"
                              accessibilityLabel={`${book.year}년 ${book.title}, ${progress.completedCount}개 문답`}
                            >
                              <BookCoverPreview book={book} size="compact" />
                            </Pressable>
                          )
                        })}
                        {emptySlots > 0 ? (
                          <View style={styles.bookSlot}>
                            <ShelfPlantProp />
                          </View>
                        ) : null}
                        {emptySlots > 1 ? <View style={styles.bookSlot} /> : null}
                      </View>

                      {/* 나무 선반 판자 */}
                      <View style={styles.woodPlankTop} />
                      <View style={styles.woodPlankFace} />

                      {/* 선반 아래 책별 컴팩트 요약 라벨 */}
                      <View style={styles.shelfMetaRow}>
                        {row.map((book) => {
                          const progress = calculateBookProgress(book)
                          return (
                            <Pressable
                              key={`${book.id}-meta`}
                              onPress={() => setSelectedBookId(book.id)}
                              style={({ pressed }) => [styles.bookMetaCompact, pressed && styles.pressed]}
                            >
                              <Text style={styles.metaYearText}>{book.year}년</Text>
                              <View style={styles.miniProgressTrack}>
                                <View style={[styles.progressFill, { width: `${progress.percent}%` }]} />
                              </View>
                              <Text style={styles.metaCountCompact}>
                                {progress.completedCount}개 · {progress.percent}%
                              </Text>
                            </Pressable>
                          )
                        })}
                        {Array.from({ length: emptySlots }).map((_, emptyIdx) => (
                          <View key={`empty-meta-${emptyIdx}`} style={styles.bookMetaSpacer} />
                        ))}
                      </View>
                    </View>
                  )
                })}
              </View>
            )}
          </View>

          <Text style={styles.footerHint}>
            책을 누르면 1년 치 문답을 펼쳐보거나 표지를 꾸밀 수 있어요
          </Text>
        </ScrollView>

        {/* 책 선택 시 뜨는 상세·진입 오버레이 시트 */}
        {selectedBook && selectedProgress ? (
          <View style={styles.detailOverlay}>
            <Pressable
              style={styles.fullFill}
              onPress={() => setSelectedBookId(null)}
              accessibilityLabel="책 상세 닫기"
            />

            <View style={[styles.detailSheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
              <View style={styles.detailTopRow}>
                <View style={styles.detailBookCol}>
                  <BookCoverPreview book={selectedBook} size="shelf" />
                </View>

                <View style={styles.detailInfoCol}>
                  <View style={styles.detailHeaderRow}>
                    <View
                      style={[
                        styles.statusTag,
                        selectedBook.status === 'ACTIVE'
                          ? styles.statusTagActive
                          : styles.statusTagArchived,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusTagText,
                          selectedBook.status === 'ACTIVE'
                            ? styles.statusTagTextActive
                            : styles.statusTagTextArchived,
                        ]}
                      >
                        {selectedBook.status === 'ACTIVE' ? '기록 중' : '보관 완료'}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setSelectedBookId(null)}
                      hitSlop={8}
                      style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
                      accessibilityRole="button"
                      accessibilityLabel="닫기"
                    >
                      <Text style={styles.closeBtnText}>✕</Text>
                    </Pressable>
                  </View>

                  <Text style={styles.detailTitle}>{selectedBook.title}</Text>
                  <Text style={styles.detailSub}>{selectedBook.subtitle}</Text>

                  <View style={styles.detailProgressBox}>
                    <View style={styles.progressTrack}>
                      <View
                        style={[styles.progressFill, { width: `${selectedProgress.percent}%` }]}
                      />
                    </View>
                    <View style={styles.progressTextRow}>
                      <Text style={styles.progressCount}>
                        {selectedProgress.completedCount} / {selectedProgress.totalTarget} 문답
                      </Text>
                      <Text style={styles.progressPercent}>{selectedProgress.percent}%</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* 최근 문답 미리보기 */}
              {selectedBook.entries?.length ? (
                <View style={styles.previewBox}>
                  <Text style={styles.previewLabel}>최근 담긴 문답 미리보기</Text>
                  {selectedBook.entries.slice(0, 2).map((entry) => (
                    <View key={entry.coupleQuestionId} style={styles.previewRow}>
                      <View style={styles.previewCatPill}>
                        <Text style={styles.previewCatText}>
                          {QNA_CATEGORY_LABELS[entry.category] ?? '문답'}
                        </Text>
                      </View>
                      <Text style={styles.previewQuestion} numberOfLines={1}>
                        #{entry.no} {entry.content}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {/* 액션 버튼 2종 (DL-79 연결 포인트) */}
              <View style={styles.detailActionRow}>
                <Pressable
                  onPress={() => handleCustomize(selectedBook)}
                  style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="책 표지 꾸미기"
                >
                  <Text style={styles.secondaryBtnText}>표지 꾸미기</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleRead(selectedBook)}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="책 펼쳐서 문답 읽기"
                >
                  <Text style={styles.primaryBtnText}>책 펼쳐서 읽기</Text>
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}

        {/* 1년 문답 책장 넘기기 열람 뷰어 (DL-79) */}
        <QnaBookReaderModal
          visible={readingBook != null}
          book={readingBook}
          loading={readingLoading}
          error={readingError}
          onRetry={readingBook ? () => loadDetailFor(readingBook) : undefined}
          onPressCustomizeCover={(targetBook) => {
            setReadingBookId(null)
            setEditingBookId(targetBook.id)
          }}
          onClose={() => setReadingBookId(null)}
        />

        {/* 책 표지 꾸미기 모달 (DL-79) */}
        <BookCoverEditorModal
          visible={editingBook != null}
          book={editingBook}
          onSave={(updatedBook, draft) => onUpdateBook?.(updatedBook, draft, editingBook)}
          onClose={() => setEditingBookId(null)}
        />

        {loading && books.length === 0 ? (
          <View style={styles.stateOverlay}>
            <ActivityIndicator size="small" color={MYPAGE_COLORS.primary} />
            <Text style={styles.stateText}>책장을 정리하는 중...</Text>
          </View>
        ) : error && books.length === 0 ? (
          <View style={styles.stateOverlay}>
            <Text style={styles.stateText}>{error}</Text>
            {onRetry ? (
              <Pressable
                onPress={onRetry}
                style={({ pressed }) => [styles.stateRetryBtn, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={styles.stateRetryText}>다시 시도</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: MYPAGE_COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: MYPAGE_COLORS.border,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 22,
    color: colors.text,
    lineHeight: 24,
  },
  headerCenter: {
    alignItems: 'center',
    gap: 2,
  },
  headerTitle: {
    fontSize: 15,
    color: colors.text,
  },
  headerSub: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
  },
  countBadgeText: {
    fontSize: 11,
    color: MYPAGE_COLORS.primaryDark,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 14,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  summaryStat: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  summaryDivider: {
    width: 1,
    height: 30,
    backgroundColor: MYPAGE_COLORS.border,
  },
  summaryLabel: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  summaryValue: {
    fontSize: 17,
    color: colors.text,
  },
  summaryValueAccent: {
    color: MYPAGE_COLORS.primaryDark,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 13.5,
    color: colors.text,
  },
  sectionCount: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
  },
  activeHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: MYPAGE_COLORS.primaryBorder,
    padding: 14,
  },
  activeHeroInfo: {
    flex: 1,
    gap: 5,
  },
  activeHeroTitle: {
    fontSize: 15,
    color: colors.text,
  },
  activeHeroSub: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
    lineHeight: 16,
  },
  bookcase: {
    backgroundColor: BOOKSHELF_COLORS.wallBg,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: BOOKSHELF_COLORS.wallBorder,
    paddingTop: 14,
    paddingHorizontal: 10,
    paddingBottom: 14,
    gap: 16,
  },
  shelfUnit: {
    gap: 0,
  },
  shelfBooksRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    paddingBottom: 5,
    gap: 6,
  },
  bookSlot: {
    flex: 1,
    alignItems: 'center',
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusTagActive: {
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderColor: MYPAGE_COLORS.primaryBorder,
  },
  statusTagArchived: {
    backgroundColor: MYPAGE_COLORS.heartSoft,
    borderColor: MYPAGE_COLORS.heartBorder,
  },
  statusTagText: {
    fontSize: 9.5,
  },
  statusTagTextActive: {
    color: MYPAGE_COLORS.primaryDark,
  },
  statusTagTextArchived: {
    color: '#B85A79',
  },
  woodPlankTop: {
    height: 7,
    backgroundColor: BOOKSHELF_COLORS.woodTop,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: BOOKSHELF_COLORS.woodShadow,
  },
  woodPlankFace: {
    height: 11,
    backgroundColor: BOOKSHELF_COLORS.woodFace,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: BOOKSHELF_COLORS.woodShadow,
    marginBottom: 10,
  },
  shelfMetaRow: {
    flexDirection: 'row',
    gap: 6,
  },
  bookMetaCompact: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BOOKSHELF_COLORS.wallBorder,
    paddingVertical: 6,
    paddingHorizontal: 7,
    alignItems: 'center',
    gap: 3,
  },
  bookMetaSpacer: {
    flex: 1,
  },
  metaYearText: {
    fontSize: 10.5,
    color: colors.text,
  },
  miniProgressTrack: {
    width: '100%',
    height: 4.5,
    borderRadius: 3,
    backgroundColor: '#ECE8DF',
    overflow: 'hidden',
  },
  metaCountCompact: {
    fontSize: 8.5,
    color: MYPAGE_COLORS.textMuted,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ECE8DF',
    overflow: 'hidden',
    marginTop: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: MYPAGE_COLORS.primary,
  },
  progressTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  progressCount: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.textMuted,
  },
  progressPercent: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  propWrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
    gap: 6,
  },
  propCaption: {
    fontSize: 9.5,
    color: '#9C8A75',
  },
  emptyShelf: {
    backgroundColor: BOOKSHELF_COLORS.wallBg,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: BOOKSHELF_COLORS.wallBorder,
    paddingVertical: 42,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 8,
  },
  emptyBookGhost: {
    width: 58,
    height: 74,
    borderRadius: 8,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#CCBFA9',
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyBookGhostText: {
    fontSize: 22,
    color: '#B5A68E',
  },
  emptyTitle: {
    fontSize: 13.5,
    color: colors.text,
  },
  emptySub: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 17,
  },
  footerHint: {
    textAlign: 'center',
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  // ---------- 책 상세 바텀시트 ----------
  detailOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    backgroundColor: 'rgba(20, 16, 32, 0.54)',
    justifyContent: 'flex-end',
  },
  fullFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  detailSheet: {
    backgroundColor: MYPAGE_COLORS.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    paddingTop: 18,
    paddingHorizontal: 16,
    gap: 14,
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  detailTopRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
  },
  detailBookCol: {
    alignItems: 'center',
  },
  detailInfoCol: {
    flex: 1,
    gap: 6,
  },
  detailHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 12,
    color: MYPAGE_COLORS.textMuted,
  },
  detailTitle: {
    fontSize: 16,
    color: colors.text,
  },
  detailSub: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
    lineHeight: 16,
  },
  detailProgressBox: {
    marginTop: 4,
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 8,
    gap: 4,
  },
  previewBox: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 12,
    gap: 8,
  },
  previewLabel: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewCatPill: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 7,
    backgroundColor: MYPAGE_COLORS.primarySoft,
  },
  previewCatText: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  previewQuestion: {
    flex: 1,
    fontSize: 11.5,
    color: colors.text,
  },
  detailActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1.2,
    borderColor: MYPAGE_COLORS.primaryBorder,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
    color: MYPAGE_COLORS.primaryDark,
  },
  primaryBtn: {
    flex: 1.3,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: MYPAGE_COLORS.primary,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontSize: 13,
    color: colors.white,
  },
  pressed: {
    opacity: 0.78,
  },
  stateOverlay: {
    position: 'absolute',
    top: 72,
    left: 16,
    right: 16,
    padding: 18,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
    gap: 10,
  },
  stateText: {
    fontSize: 12,
    color: MYPAGE_COLORS.textMuted,
    textAlign: 'center',
  },
  stateRetryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: MYPAGE_COLORS.primary,
  },
  stateRetryText: {
    fontSize: 12,
    color: colors.white,
  },
})
