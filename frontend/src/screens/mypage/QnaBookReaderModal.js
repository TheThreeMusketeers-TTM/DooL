import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { MYPAGE_COLORS } from './mypageMock.js'
import {
  BOOKSHELF_COLORS,
  filterEntriesByMonth,
  getAvailableMonths,
  getBookPalette,
  QNA_CATEGORY_LABELS,
} from './qnaBookshelfData.js'

function formatPageDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return ''
  return dateStr.replaceAll('-', '.')
}

/**
 * 1년 문답 책장 넘기기 열람 뷰어 (DL-79, 5-2-2).
 * - 연도별 문답 책을 펼쳐 월별 필터 또는 이전/다음 페이지 넘기기로 질문·내 답변·연인 답변·사진·답글을 열람한다.
 */
export default function QnaBookReaderModal({
  visible,
  book,
  loading = false,
  error = null,
  onRetry,
  onPressCustomizeCover,
  onClose,
}) {
  const insets = useSafeAreaInsets()
  const [selectedMonth, setSelectedMonth] = useState(null) // null = 전체
  const [pageIndex, setPageIndex] = useState(0)

  useEffect(() => {
    if (!visible) return
    setSelectedMonth(null)
    setPageIndex(0)
  }, [visible, book?.id])

  const entries = book?.entries ?? []
  const availableMonths = useMemo(() => getAvailableMonths(entries), [entries])
  const visibleEntries = useMemo(
    () => filterEntriesByMonth(entries, selectedMonth),
    [entries, selectedMonth],
  )

  useEffect(() => {
    setPageIndex(0)
  }, [selectedMonth])

  if (!book) return null

  const palette = getBookPalette(book.coverColor)
  const totalPages = visibleEntries.length
  const safeIndex = totalPages > 0 ? Math.min(pageIndex, totalPages - 1) : 0
  const currentEntry = visibleEntries[safeIndex] ?? null

  const canPrev = safeIndex > 0
  const canNext = safeIndex < totalPages - 1

  const handleStep = (delta) => {
    const next = safeIndex + delta
    if (next < 0 || next >= totalPages) return
    setPageIndex(next)
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.root, { paddingTop: insets.top }]}>
        {/* 상단 헤더 */}
        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="책장으로 돌아가기"
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {book.title}
            </Text>
            <Text style={styles.headerSub}>
              {book.year}년 · {book.completedCount}개 문답 기록
            </Text>
          </View>

          {onPressCustomizeCover ? (
            <Pressable
              onPress={() => onPressCustomizeCover(book)}
              hitSlop={8}
              style={({ pressed }) => [styles.coverEditBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="책 표지 꾸미기"
            >
              <Text style={styles.coverEditText}>표지</Text>
            </Pressable>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        {/* 월별 빠른 이동 탭 */}
        <View style={styles.monthBarWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.monthBar}
          >
            <Pressable
              onPress={() => setSelectedMonth(null)}
              style={({ pressed }) => [
                styles.monthChip,
                selectedMonth === null && [styles.monthChipActive, { backgroundColor: palette.cover, borderColor: palette.spine }],
                pressed && styles.pressed,
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: selectedMonth === null }}
            >
              <Text
                style={[
                  styles.monthChipText,
                  selectedMonth === null && { color: palette.text },
                ]}
              >
                전체 {entries.length}
              </Text>
            </Pressable>

            {availableMonths.map((month) => {
              const active = selectedMonth === month
              return (
                <Pressable
                  key={`m-${month}`}
                  onPress={() => setSelectedMonth(month)}
                  style={({ pressed }) => [
                    styles.monthChip,
                    active && [styles.monthChipActive, { backgroundColor: palette.cover, borderColor: palette.spine }],
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.monthChipText, active && { color: palette.text }]}>
                    {month}월
                  </Text>
                </Pressable>
              )
            })}
          </ScrollView>
        </View>

        {/* 펼쳐진 종이 책 페이지 영역 */}
        <ScrollView
          style={styles.pageScroll}
          contentContainerStyle={styles.pageScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {loading ? (
            <View style={styles.emptyPage}>
              <ActivityIndicator size="small" color={MYPAGE_COLORS.primary} />
              <Text style={styles.emptyPageTitle}>문답 페이지를 펼치는 중...</Text>
            </View>
          ) : error ? (
            <View style={styles.emptyPage}>
              <Text style={styles.emptyPageTitle}>문답을 불러오지 못했어요</Text>
              <Text style={styles.emptyPageSub}>{error}</Text>
              {onRetry ? (
                <Pressable
                  onPress={onRetry}
                  style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <Text style={styles.retryBtnText}>다시 불러오기</Text>
                </Pressable>
              ) : null}
            </View>
          ) : currentEntry ? (
            <View style={styles.bookSpread}>
              {/* 왼쪽 책 제본 컬러 띠 */}
              <View style={[styles.bindingStrip, { backgroundColor: palette.cover }]} />

              <View style={styles.paperBody}>
                {/* 페이지 상단: 질문 번호 · 날짜 · 카테고리 */}
                <View style={styles.pageMetaRow}>
                  <View style={styles.pageMetaLeft}>
                    <View style={[styles.noPill, { backgroundColor: palette.accent }]}>
                      <Text style={[styles.noPillText, { color: palette.spine }]}>
                        Q.{currentEntry.no}
                      </Text>
                    </View>
                    <View style={styles.catPill}>
                      <Text style={styles.catPillText}>
                        {QNA_CATEGORY_LABELS[currentEntry.category] ?? '문답'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.dateText}>{formatPageDate(currentEntry.date)}</Text>
                </View>

                {/* 질문 본문 */}
                <View style={styles.questionBox}>
                  <Text style={styles.questionText}>{currentEntry.content}</Text>
                </View>

                {/* 사진 질문이면 사진 표시 */}
                {currentEntry.photoUrl ? (
                  <View style={styles.photoWrap}>
                    <Image
                      source={{ uri: currentEntry.photoUrl }}
                      style={styles.entryPhoto}
                      resizeMode="cover"
                    />
                  </View>
                ) : null}
                {currentEntry.partnerPhotoUrl ? (
                  <View style={styles.photoWrap}>
                    <Image
                      source={{ uri: currentEntry.partnerPhotoUrl }}
                      style={styles.entryPhoto}
                      resizeMode="cover"
                    />
                  </View>
                ) : null}

                {/* 두 사람의 답변 */}
                <View style={styles.answersWrap}>
                  <View style={styles.meAnswerCard}>
                    <View style={styles.answerHeader}>
                      <View style={styles.meDot} />
                      <Text style={styles.answerAuthor}>
                        {currentEntry.me?.nickname || '나'}의 답
                      </Text>
                    </View>
                    <Text style={styles.answerText}>{currentEntry.me?.answer}</Text>
                  </View>

                  <View style={styles.partnerAnswerCard}>
                    <View style={styles.answerHeader}>
                      <View style={styles.partnerDot} />
                      <Text style={styles.answerAuthor}>
                        {currentEntry.partner?.nickname || '연인'}의 답
                      </Text>
                    </View>
                    <Text style={styles.answerText}>{currentEntry.partner?.answer}</Text>
                  </View>
                </View>

                {/* 답글 메모 */}
                {currentEntry.replies?.length ? (
                  <View style={styles.repliesBox}>
                    <Text style={styles.repliesTitle}>주고받은 답글</Text>
                    {currentEntry.replies.map((reply) => (
                      <View key={reply.id} style={styles.replyRow}>
                        <Text style={styles.replyAuthor}>{reply.author}</Text>
                        <Text style={styles.replyText}>{reply.text}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {/* 종이 하단 페이지 번호 */}
                <Text style={styles.pageFooterNo}>
                  — {String(safeIndex + 1).padStart(2, '0')} / {String(totalPages).padStart(2, '0')} —
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.emptyPage}>
              <Text style={styles.emptyPageTitle}>아직 펼쳐볼 문답 페이지가 없어요</Text>
              <Text style={styles.emptyPageSub}>
                기록 탭에서 1일 1문답에 둘이 함께 답하면{'\n'}
                이곳에 하루씩 소중한 페이지가 채워져요!
              </Text>
            </View>
          )}
        </ScrollView>

        {/* 하단 페이지 넘기기 바 */}
        <View style={[styles.pagerBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable
            onPress={() => handleStep(-1)}
            disabled={!canPrev}
            style={({ pressed }) => [
              styles.pagerBtn,
              !canPrev && styles.pagerBtnDisabled,
              pressed && canPrev && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="이전 페이지"
          >
            <Text style={[styles.pagerBtnText, !canPrev && styles.pagerBtnTextDisabled]}>
              ‹ 이전
            </Text>
          </Pressable>

          <View style={styles.pagerCenter}>
            <Text style={styles.pagerCount}>
              {totalPages > 0 ? `${safeIndex + 1} / ${totalPages} 페이지` : '0 페이지'}
            </Text>
            {totalPages > 1 ? (
              <View style={styles.dotRow}>
                {visibleEntries.slice(0, 7).map((entry, idx) => (
                  <View
                    key={entry.coupleQuestionId}
                    style={[
                      styles.pageDot,
                      idx === safeIndex && { backgroundColor: palette.cover, width: 14 },
                    ]}
                  />
                ))}
              </View>
            ) : null}
          </View>

          <Pressable
            onPress={() => handleStep(1)}
            disabled={!canNext}
            style={({ pressed }) => [
              styles.pagerBtn,
              !canNext && styles.pagerBtnDisabled,
              pressed && canNext && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="다음 페이지"
          >
            <Text style={[styles.pagerBtnText, !canNext && styles.pagerBtnTextDisabled]}>
              다음 ›
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BOOKSHELF_COLORS.wallBg,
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
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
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
  coverEditBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
  },
  coverEditText: {
    fontSize: 11,
    color: MYPAGE_COLORS.primaryDark,
  },
  headerSpacer: {
    width: 44,
  },
  monthBarWrap: {
    backgroundColor: colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: MYPAGE_COLORS.border,
  },
  monthBar: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 6,
  },
  monthChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
  },
  monthChipActive: {
    borderWidth: 1,
  },
  monthChipText: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
  },
  pageScroll: {
    flex: 1,
  },
  pageScrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  bookSpread: {
    flexDirection: 'row',
    backgroundColor: BOOKSHELF_COLORS.paperEdge,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: BOOKSHELF_COLORS.paperLine,
    overflow: 'hidden',
    shadowColor: '#3E2D1A',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  bindingStrip: {
    width: 10,
  },
  paperBody: {
    flex: 1,
    padding: 16,
    gap: 14,
  },
  pageMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noPill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  noPillText: {
    fontSize: 11,
  },
  catPill: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
  },
  catPillText: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
  },
  dateText: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
  },
  questionBox: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#F7F3EA',
    borderWidth: 1,
    borderColor: '#EAE1CE',
  },
  questionText: {
    fontSize: 15,
    color: colors.text,
    lineHeight: 23,
  },
  photoWrap: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: BOOKSHELF_COLORS.paperLine,
    backgroundColor: '#EFECE6',
  },
  entryPhoto: {
    width: '100%',
    height: 190,
  },
  answersWrap: {
    gap: 10,
  },
  meAnswerCard: {
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
    padding: 12,
    gap: 5,
  },
  partnerAnswerCard: {
    backgroundColor: MYPAGE_COLORS.heartSoft,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.heartBorder,
    padding: 12,
    gap: 5,
  },
  answerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  meDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: MYPAGE_COLORS.primary,
  },
  partnerDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: MYPAGE_COLORS.heart,
  },
  answerAuthor: {
    fontSize: 11,
    color: colors.text2,
  },
  answerText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 20,
  },
  repliesBox: {
    backgroundColor: '#FAF7F0',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EBE3D3',
    padding: 11,
    gap: 6,
  },
  repliesTitle: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  replyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  replyAuthor: {
    fontSize: 11,
    color: MYPAGE_COLORS.primaryDark,
  },
  replyText: {
    flex: 1,
    fontSize: 11.5,
    color: colors.text2,
    lineHeight: 17,
  },
  pageFooterNo: {
    textAlign: 'center',
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
    marginTop: 4,
  },
  emptyPage: {
    backgroundColor: BOOKSHELF_COLORS.paperEdge,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: BOOKSHELF_COLORS.wallBorder,
    paddingVertical: 56,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 8,
  },
  emptyPageTitle: {
    fontSize: 14,
    color: colors.text,
  },
  emptyPageSub: {
    fontSize: 11.5,
    color: MYPAGE_COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  retryBtn: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: MYPAGE_COLORS.primary,
  },
  retryBtnText: {
    fontSize: 12,
    color: colors.white,
  },
  pagerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: MYPAGE_COLORS.border,
  },
  pagerBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
  },
  pagerBtnDisabled: {
    backgroundColor: MYPAGE_COLORS.bg,
    borderColor: MYPAGE_COLORS.border,
  },
  pagerBtnText: {
    fontSize: 12.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  pagerBtnTextDisabled: {
    color: colors.faint,
  },
  pagerCenter: {
    alignItems: 'center',
    gap: 5,
  },
  pagerCount: {
    fontSize: 11.5,
    color: colors.text2,
  },
  dotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pageDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DDD8CC',
  },
  pressed: {
    opacity: 0.78,
  },
})
