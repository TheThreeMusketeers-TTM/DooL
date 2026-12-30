import { useEffect, useMemo, useRef, useState } from 'react'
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

const VIEW_MODES = [
  { key: 'compact', label: '간단히 보기' },
  { key: 'detail', label: '자세히 보기' },
]

function formatEntryDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return ''
  return dateStr.replaceAll('-', '.')
}

/**
 * 1년 문답 스크롤 열람 뷰어 (DL-79, DL-106).
 * - 오래된 순(오름차순: 1월 → 12월, Q.1 → Q.2 …)으로 세로 스크롤하며 열람한다.
 * - 상단 토글로 '간단히 보기'(컴팩트 카드, 개별 탭 펼침/접기)와 '자세히 보기'(전체 펼침)를 전환한다.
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
  const scrollRef = useRef(null)
  const [selectedMonth, setSelectedMonth] = useState(null) // null = 전체
  const [viewMode, setViewMode] = useState('compact') // 'compact' | 'detail'
  const [expandedIds, setExpandedIds] = useState({})

  useEffect(() => {
    if (!visible) return
    setSelectedMonth(null)
    setViewMode('compact')
    setExpandedIds({})
  }, [visible, book?.id])

  const entries = book?.entries ?? []
  const availableMonths = useMemo(() => getAvailableMonths(entries), [entries])
  const visibleEntries = useMemo(
    () => filterEntriesByMonth(entries, selectedMonth),
    [entries, selectedMonth],
  )

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false })
  }, [selectedMonth, viewMode])

  if (!book) return null

  const palette = getBookPalette(book.coverColor)

  const handleToggleExpand = (coupleQuestionId) => {
    setExpandedIds((prev) => ({
      ...prev,
      [coupleQuestionId]: !prev[coupleQuestionId],
    }))
  }

  const handleChangeViewMode = (nextMode) => {
    setViewMode(nextMode)
    if (nextMode === 'compact') {
      setExpandedIds({})
    }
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

        {/* 보기 모드 전환 바 (간단히 보기 / 자세히 보기) + 정렬 안내 */}
        <View style={styles.toolbarWrap}>
          <View style={styles.modeSegment}>
            {VIEW_MODES.map((mode) => {
              const active = viewMode === mode.key
              return (
                <Pressable
                  key={mode.key}
                  onPress={() => handleChangeViewMode(mode.key)}
                  style={({ pressed }) => [
                    styles.modeBtn,
                    active && [styles.modeBtnActive, { backgroundColor: palette.cover }],
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.modeBtnText, active && { color: palette.text }]}>
                    {mode.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>

          <Text style={styles.orderHint}>
            {visibleEntries.length}개 · 오래된 순
          </Text>
        </View>

        {/* 월별 빠른 이동 탭 (1월 → 12월 오름차순) */}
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
                selectedMonth === null && [
                  styles.monthChipActive,
                  { backgroundColor: palette.cover, borderColor: palette.spine },
                ],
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
                    active && [
                      styles.monthChipActive,
                      { backgroundColor: palette.cover, borderColor: palette.spine },
                    ],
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

        {/* 세로 스크롤 문답 목록 */}
        <ScrollView
          ref={scrollRef}
          style={styles.listScroll}
          contentContainerStyle={[
            styles.listScrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 24 },
          ]}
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
          ) : visibleEntries.length > 0 ? (
            visibleEntries.map((entry) => {
              const isExpanded = viewMode === 'detail' || Boolean(expandedIds[entry.coupleQuestionId])
              const hasPhoto = Boolean(entry.photoUrl || entry.partnerPhotoUrl)
              const replyCount = entry.replies?.length ?? 0

              if (!isExpanded) {
                return (
                  <Pressable
                    key={entry.coupleQuestionId}
                    onPress={() => handleToggleExpand(entry.coupleQuestionId)}
                    style={({ pressed }) => [styles.compactCard, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel={`질문 ${entry.no} 자세히 펼치기`}
                  >
                    <View style={[styles.compactAccentBar, { backgroundColor: palette.cover }]} />
                    <View style={styles.compactBody}>
                      <View style={styles.compactMetaRow}>
                        <View style={styles.pageMetaLeft}>
                          <View style={[styles.noPill, { backgroundColor: palette.accent }]}>
                            <Text style={[styles.noPillText, { color: palette.spine }]}>
                              Q.{entry.no}
                            </Text>
                          </View>
                          <View style={styles.catPill}>
                            <Text style={styles.catPillText}>
                              {QNA_CATEGORY_LABELS[entry.category] ?? '문답'}
                            </Text>
                          </View>
                          {hasPhoto ? (
                            <View style={styles.miniTagPill}>
                              <Text style={styles.miniTagText}>사진</Text>
                            </View>
                          ) : null}
                          {replyCount > 0 ? (
                            <View style={styles.miniTagPill}>
                              <Text style={styles.miniTagText}>댓글 {replyCount}</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.dateText}>{formatEntryDate(entry.date)}</Text>
                      </View>

                      <Text style={styles.compactQuestion} numberOfLines={2}>
                        {entry.content}
                      </Text>

                      <View style={styles.compactFooterRow}>
                        <Text style={styles.compactSnippet} numberOfLines={1}>
                          {entry.me?.nickname || '나'}: {entry.me?.answer || '답변 대기 중'}
                        </Text>
                        <Text style={styles.expandCue}>펼쳐보기 ⌄</Text>
                      </View>
                    </View>
                  </Pressable>
                )
              }

              return (
                <View key={entry.coupleQuestionId} style={styles.bookSpread}>
                  <View style={[styles.bindingStrip, { backgroundColor: palette.cover }]} />

                  <View style={styles.paperBody}>
                    {/* 카드 상단: 질문 번호 · 카테고리 · 날짜 (간단히 보기 모드일 때 접기 버튼 제공) */}
                    <View style={styles.pageMetaRow}>
                      <View style={styles.pageMetaLeft}>
                        <View style={[styles.noPill, { backgroundColor: palette.accent }]}>
                          <Text style={[styles.noPillText, { color: palette.spine }]}>
                            Q.{entry.no}
                          </Text>
                        </View>
                        <View style={styles.catPill}>
                          <Text style={styles.catPillText}>
                            {QNA_CATEGORY_LABELS[entry.category] ?? '문답'}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.detailMetaRight}>
                        <Text style={styles.dateText}>{formatEntryDate(entry.date)}</Text>
                        {viewMode === 'compact' ? (
                          <Pressable
                            onPress={() => handleToggleExpand(entry.coupleQuestionId)}
                            hitSlop={8}
                            style={({ pressed }) => [styles.collapseBtn, pressed && styles.pressed]}
                            accessibilityRole="button"
                            accessibilityLabel={`질문 ${entry.no} 접기`}
                          >
                            <Text style={styles.collapseBtnText}>접기 ⌃</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>

                    {/* 질문 본문 */}
                    <View style={styles.questionBox}>
                      <Text style={styles.questionText}>{entry.content}</Text>
                    </View>

                    {/* 사진 질문이면 사진 표시 */}
                    {entry.photoUrl ? (
                      <View style={styles.photoWrap}>
                        <Image
                          source={{ uri: entry.photoUrl }}
                          style={styles.entryPhoto}
                          resizeMode="cover"
                        />
                      </View>
                    ) : null}
                    {entry.partnerPhotoUrl ? (
                      <View style={styles.photoWrap}>
                        <Image
                          source={{ uri: entry.partnerPhotoUrl }}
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
                            {entry.me?.nickname || '나'}의 답
                          </Text>
                        </View>
                        <Text style={styles.answerText}>{entry.me?.answer}</Text>
                      </View>

                      <View style={styles.partnerAnswerCard}>
                        <View style={styles.answerHeader}>
                          <View style={styles.partnerDot} />
                          <Text style={styles.answerAuthor}>
                            {entry.partner?.nickname || '연인'}의 답
                          </Text>
                        </View>
                        <Text style={styles.answerText}>{entry.partner?.answer}</Text>
                      </View>
                    </View>

                    {/* 1문제 기준 주고받은 댓글 */}
                    {replyCount > 0 ? (
                      <View style={styles.repliesBox}>
                        <Text style={styles.repliesTitle}>이 문답의 댓글 {replyCount}</Text>
                        {entry.replies.map((reply) => (
                          <View key={reply.id} style={styles.replyRow}>
                            <Text style={styles.replyAuthor}>{reply.author}</Text>
                            <Text style={styles.replyText}>{reply.text}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </View>
                </View>
              )
            })
          ) : (
            <View style={styles.emptyPage}>
              <Text style={styles.emptyPageTitle}>아직 펼쳐볼 문답 기록이 없어요</Text>
              <Text style={styles.emptyPageSub}>
                기록 탭에서 1일 1문답에 둘이 함께 답하면{'\n'}
                이곳에 하루씩 소중한 기록이 오름차순으로 채워져요!
              </Text>
            </View>
          )}
        </ScrollView>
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
    paddingHorizontal: 10,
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
    borderRadius: 10,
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
  toolbarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
    backgroundColor: colors.white,
    gap: 10,
  },
  modeSegment: {
    flexDirection: 'row',
    backgroundColor: MYPAGE_COLORS.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 2,
    gap: 2,
  },
  modeBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
  },
  modeBtnActive: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  modeBtnText: {
    fontSize: 11,
    color: colors.text2,
  },
  orderHint: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  monthBarWrap: {
    backgroundColor: colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: MYPAGE_COLORS.border,
  },
  monthBar: {
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 9,
    gap: 7,
  },
  monthChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
  },
  monthChipActive: {
    borderWidth: 1.5,
  },
  monthChipText: {
    fontSize: 11,
    color: colors.text2,
  },
  listScroll: {
    flex: 1,
  },
  listScrollContent: {
    padding: 14,
    gap: 12,
  },
  compactCard: {
    flexDirection: 'row',
    backgroundColor: BOOKSHELF_COLORS.paperEdge,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BOOKSHELF_COLORS.wallBorder,
    overflow: 'hidden',
  },
  compactAccentBar: {
    width: 6,
  },
  compactBody: {
    flex: 1,
    paddingHorizontal: 13,
    paddingVertical: 12,
    gap: 7,
  },
  compactMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  compactQuestion: {
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.text,
  },
  compactFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BOOKSHELF_COLORS.paperLine,
  },
  compactSnippet: {
    flex: 1,
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
  },
  expandCue: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  miniTagPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: MYPAGE_COLORS.primarySoft,
  },
  miniTagText: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  bookSpread: {
    flexDirection: 'row',
    backgroundColor: BOOKSHELF_COLORS.paperEdge,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: BOOKSHELF_COLORS.wallBorder,
    overflow: 'hidden',
    shadowColor: '#5B4636',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  bindingStrip: {
    width: 10,
  },
  paperBody: {
    flex: 1,
    padding: 15,
    gap: 12,
  },
  pageMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pageMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  detailMetaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  collapseBtn: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: '#F3EFE6',
    borderWidth: 1,
    borderColor: BOOKSHELF_COLORS.paperLine,
  },
  collapseBtnText: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
  },
  noPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  noPillText: {
    fontSize: 10.5,
  },
  catPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: '#F3EFE6',
  },
  catPillText: {
    fontSize: 10,
    color: '#6E5E4B',
  },
  dateText: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  questionBox: {
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: BOOKSHELF_COLORS.paperLine,
  },
  questionText: {
    fontSize: 14.5,
    lineHeight: 22,
    color: colors.text,
  },
  photoWrap: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: BOOKSHELF_COLORS.paperLine,
    backgroundColor: '#ECE7DB',
  },
  entryPhoto: {
    width: '100%',
    height: 176,
  },
  answersWrap: {
    gap: 9,
  },
  meAnswerCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
    padding: 11,
    gap: 5,
  },
  partnerAnswerCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.heartBorder,
    padding: 11,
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
    color: MYPAGE_COLORS.textMuted,
  },
  answerText: {
    fontSize: 12.5,
    lineHeight: 19,
    color: colors.text,
  },
  repliesBox: {
    backgroundColor: '#F6F2E8',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: BOOKSHELF_COLORS.paperLine,
    padding: 11,
    gap: 6,
  },
  repliesTitle: {
    fontSize: 10.5,
    color: '#7A6855',
  },
  replyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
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
  pressed: {
    opacity: 0.78,
  },
})
