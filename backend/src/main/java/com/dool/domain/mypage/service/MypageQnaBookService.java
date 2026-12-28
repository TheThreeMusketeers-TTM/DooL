package com.dool.domain.mypage.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.mypage.dto.QnaBookDetailResponse;
import com.dool.domain.mypage.dto.QnaBookDetailResponse.AnswerEntry;
import com.dool.domain.mypage.dto.QnaBookDetailResponse.BookEntry;
import com.dool.domain.mypage.dto.QnaBookDetailResponse.ReplyEntry;
import com.dool.domain.mypage.dto.QnaBookSummaryResponse;
import com.dool.domain.mypage.dto.QnaBookSummaryResponse.PreviewEntry;
import com.dool.domain.mypage.dto.UpdateQnaBookCoverRequest;
import com.dool.domain.mypage.entity.QnaBookCover;
import com.dool.domain.mypage.repository.QnaBookCoverRepository;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Reply;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import com.dool.global.storage.FileUploadService;
import com.dool.global.storage.UploadKind;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 1년 서재 — 연간 1일 1문답 책장 조회 · 열람 · 표지 꾸미기 서비스 (DL-84).
 * 기존 qna 도메인의 couple_questions · answers · replies 데이터를 연도별로 묶어 제공한다.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MypageQnaBookService {

    private static final int COUPLE_SIZE = 2;
    private static final int PREVIEW_LIMIT = 2;
    private static final int MIN_BOOK_YEAR = 2000;
    private static final Set<String> ALLOWED_PALETTES = Set.of(
            "lavender", "rose", "sage", "butter", "sky", "peach", "mocha", "navy");
    private static final Set<String> ALLOWED_STICKERS = Set.of(
            "heart", "star", "clover", "flower", "moon", "crown", "ribbon", "paw");

    private final CoupleRepository coupleRepository;
    private final CoupleQuestionRepository coupleQuestionRepository;
    private final AnswerRepository answerRepository;
    private final QnaBookCoverRepository qnaBookCoverRepository;
    private final FileUploadService fileUploadService;
    private final EntityManager entityManager;
    private final Clock clock;

    /** 연도별 1일 1문답 책장 목록 조회 (최신 연도순) */
    public List<QnaBookSummaryResponse> getBooks(Long userId) {
        Couple couple = findCouple(userId);
        int currentYear = LocalDate.now(clock).getYear();

        List<CoupleQuestion> allQuestions = coupleQuestionRepository.findByCoupleIdOrderByNoDesc(couple.getId());
        Map<Long, List<Answer>> answersByQuestion = answerRepository.findByCoupleId(couple.getId()).stream()
                .collect(Collectors.groupingBy(a -> a.getCoupleQuestion().getId()));
        Map<Integer, QnaBookCover> coversByYear = qnaBookCoverRepository
                .findByCoupleIdOrderByBookYearDesc(couple.getId()).stream()
                .collect(Collectors.toMap(QnaBookCover::getBookYear, Function.identity()));

        // 답변이 1건 이상 존재하는 질문만 연도별로 묶는다
        Map<Integer, List<CoupleQuestion>> questionsByYear = allQuestions.stream()
                .filter(cq -> !answersByQuestion.getOrDefault(cq.getId(), List.of()).isEmpty())
                .collect(Collectors.groupingBy(cq -> cq.getDate().getYear()));

        Set<Integer> years = new TreeSet<>(Comparator.reverseOrder());
        years.addAll(questionsByYear.keySet());
        years.addAll(coversByYear.keySet());

        return years.stream()
                .map(year -> toSummary(
                        year,
                        currentYear,
                        questionsByYear.getOrDefault(year, List.of()),
                        answersByQuestion,
                        coversByYear.get(year)))
                .toList();
    }

    /** 특정 연도의 문답 책 펼치기 (월별 필터 ?month=1..12 지원, 답변·댓글 일괄 조회) */
    public QnaBookDetailResponse getBookDetail(Long userId, int year, Integer month) {
        if (month != null && (month < 1 || month > 12)) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        Couple couple = findCouple(userId);
        int currentYear = LocalDate.now(clock).getYear();

        Map<Long, List<Answer>> answersByQuestion = answerRepository.findByCoupleId(couple.getId()).stream()
                .collect(Collectors.groupingBy(a -> a.getCoupleQuestion().getId()));
        List<CoupleQuestion> yearQuestions = coupleQuestionRepository.findByCoupleIdOrderByNoDesc(couple.getId())
                .stream()
                .filter(cq -> cq.getDate().getYear() == year)
                .filter(cq -> !answersByQuestion.getOrDefault(cq.getId(), List.of()).isEmpty())
                .sorted(Comparator.comparing(CoupleQuestion::getDate).thenComparingInt(CoupleQuestion::getNo))
                .toList();
        QnaBookCover cover = qnaBookCoverRepository.findByCoupleIdAndBookYear(couple.getId(), year).orElse(null);

        if (yearQuestions.isEmpty() && cover == null) {
            throw new BusinessException(ErrorCode.QNA_BOOK_NOT_FOUND);
        }

        List<CoupleQuestion> filteredQuestions = month == null
                ? yearQuestions
                : yearQuestions.stream()
                        .filter(cq -> cq.getDate().getMonthValue() == month)
                        .toList();

        List<Long> answerIds = filteredQuestions.stream()
                .flatMap(cq -> answersByQuestion.getOrDefault(cq.getId(), List.of()).stream())
                .map(Answer::getId)
                .toList();
        Map<Long, List<Reply>> repliesByAnswer = findRepliesByAnswerIds(answerIds);

        List<BookEntry> entries = filteredQuestions.stream()
                .map(cq -> toBookEntry(
                        cq,
                        answersByQuestion.getOrDefault(cq.getId(), List.of()),
                        repliesByAnswer,
                        userId))
                .toList();

        QnaBookSummaryResponse meta = toSummary(year, currentYear, yearQuestions, answersByQuestion, cover);
        return new QnaBookDetailResponse(
                meta.year(),
                meta.status(),
                meta.title(),
                meta.subtitle(),
                meta.paletteKey(),
                meta.stickerKey(),
                meta.coverPhotoUrl(),
                meta.completedCount(),
                meta.totalTarget(),
                meta.availableMonths(),
                month,
                entries);
    }

    /** 특정 연도의 문답 책 표지 꾸미기 저장 (신규 생성 또는 수정) */
    @Transactional
    public QnaBookSummaryResponse saveCover(Long userId, int year, UpdateQnaBookCoverRequest request) {
        LocalDateTime now = LocalDateTime.now(clock);
        int currentYear = now.getYear();
        if (year < MIN_BOOK_YEAR || year > currentYear) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }

        String title = normalizeOptionalText(request.title(), QnaBookCover.TITLE_MAX_LENGTH);
        String subtitle = normalizeOptionalText(request.subtitle(), QnaBookCover.SUBTITLE_MAX_LENGTH);
        String paletteKey = normalizePalette(request.paletteKey());
        String stickerKey = normalizeSticker(request.stickerKey());
        String coverPhotoUrl = normalizeCoverPhotoUrl(request.coverPhotoUrl());

        Couple couple = findCouple(userId);
        QnaBookCover cover = qnaBookCoverRepository.findByCoupleIdAndBookYear(couple.getId(), year)
                .map(existing -> {
                    existing.update(title, subtitle, paletteKey, stickerKey, coverPhotoUrl, now);
                    return existing;
                })
                .orElseGet(() -> qnaBookCoverRepository.save(QnaBookCover.of(
                        couple, year, title, subtitle, paletteKey, stickerKey, coverPhotoUrl, now)));

        Map<Long, List<Answer>> answersByQuestion = answerRepository.findByCoupleId(couple.getId()).stream()
                .collect(Collectors.groupingBy(a -> a.getCoupleQuestion().getId()));
        List<CoupleQuestion> yearQuestions = coupleQuestionRepository.findByCoupleIdOrderByNoDesc(couple.getId())
                .stream()
                .filter(cq -> cq.getDate().getYear() == year)
                .filter(cq -> !answersByQuestion.getOrDefault(cq.getId(), List.of()).isEmpty())
                .sorted(Comparator.comparing(CoupleQuestion::getDate).thenComparingInt(CoupleQuestion::getNo))
                .toList();

        return toSummary(year, currentYear, yearQuestions, answersByQuestion, cover);
    }

    private String normalizeOptionalText(String raw, int maxLength) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.codePointCount(0, trimmed.length()) > maxLength) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        return trimmed;
    }

    private String normalizePalette(String raw) {
        if (raw == null || raw.isBlank()) {
            return QnaBookCover.DEFAULT_PALETTE_KEY;
        }
        String key = raw.trim();
        if (!ALLOWED_PALETTES.contains(key)) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        return key;
    }

    private String normalizeSticker(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String key = raw.trim();
        if (!ALLOWED_STICKERS.contains(key)) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        return key;
    }

    private String normalizeCoverPhotoUrl(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String url = raw.trim();
        if (!fileUploadService.isUploadedUrl(url, UploadKind.IMAGE)) {
            throw new BusinessException(ErrorCode.INVALID_IMAGE_URL);
        }
        return url;
    }

    private Map<Long, List<Reply>> findRepliesByAnswerIds(List<Long> answerIds) {
        if (answerIds.isEmpty()) {
            return Map.of();
        }
        List<Reply> replies = entityManager.createQuery(
                        "select r from Reply r join fetch r.user where r.answer.id in :answerIds"
                                + " order by r.createdAt asc, r.id asc",
                        Reply.class)
                .setParameter("answerIds", answerIds)
                .getResultList();
        return replies.stream().collect(Collectors.groupingBy(r -> r.getAnswer().getId()));
    }

    private BookEntry toBookEntry(
            CoupleQuestion cq,
            List<Answer> answers,
            Map<Long, List<Reply>> repliesByAnswer,
            Long userId) {
        Answer myAns = answers.stream().filter(a -> a.getUser().getId().equals(userId)).findFirst().orElse(null);
        Answer partnerAns = answers.stream().filter(a -> !a.getUser().getId().equals(userId)).findFirst().orElse(null);
        boolean bothAnswered = myAns != null && partnerAns != null;

        // 1일 1문답 자물쇠 규칙: 둘 다 답하기 전에는 상대방 답 내용과 댓글을 비공개로 유지한다
        AnswerEntry myEntry = myAns != null ? toAnswerEntry(myAns) : null;
        AnswerEntry partnerEntry = bothAnswered ? toAnswerEntry(partnerAns) : null;

        List<ReplyEntry> replyEntries = List.of();
        if (bothAnswered) {
            List<Reply> merged = new ArrayList<>();
            merged.addAll(repliesByAnswer.getOrDefault(myAns.getId(), List.of()));
            merged.addAll(repliesByAnswer.getOrDefault(partnerAns.getId(), List.of()));
            merged.sort(Comparator.comparing(Reply::getCreatedAt).thenComparing(Reply::getId));
            replyEntries = merged.stream()
                    .map(r -> new ReplyEntry(
                            r.getId(),
                            r.getAnswer().getId(),
                            r.getUser().getId(),
                            r.getUser().getNickname(),
                            r.getUser().getId().equals(userId),
                            r.getContent(),
                            r.getCreatedAt()))
                    .toList();
        }

        return new BookEntry(
                cq.getId(),
                cq.getNo(),
                cq.getDate(),
                cq.getQuestion().getCategory(),
                cq.getQuestion().getType(),
                cq.getQuestion().getContent(),
                bothAnswered,
                partnerAns != null,
                myEntry,
                partnerEntry,
                replyEntries);
    }

    private AnswerEntry toAnswerEntry(Answer answer) {
        return new AnswerEntry(
                answer.getId(),
                answer.getUser().getNickname(),
                answer.getContent(),
                answer.getPhotoUrl(),
                answer.getCreatedAt(),
                answer.isEdited());
    }

    private QnaBookSummaryResponse toSummary(
            int year,
            int currentYear,
            List<CoupleQuestion> yearQuestions,
            Map<Long, List<Answer>> answersByQuestion,
            QnaBookCover cover) {
        int completedCount = (int) yearQuestions.stream()
                .filter(cq -> answersByQuestion.getOrDefault(cq.getId(), List.of()).size() >= COUPLE_SIZE)
                .count();

        List<Integer> availableMonths = yearQuestions.stream()
                .map(cq -> cq.getDate().getMonthValue())
                .distinct()
                .sorted()
                .toList();

        List<PreviewEntry> previews = yearQuestions.stream()
                .sorted(Comparator.comparing(CoupleQuestion::getDate).thenComparingInt(CoupleQuestion::getNo).reversed())
                .limit(PREVIEW_LIMIT)
                .map(cq -> new PreviewEntry(
                        cq.getId(),
                        cq.getNo(),
                        cq.getDate(),
                        cq.getQuestion().getCategory(),
                        cq.getQuestion().getType(),
                        cq.getQuestion().getContent()))
                .toList();

        String status = year == currentYear ? "ACTIVE" : "ARCHIVED";
        String title = cover != null && cover.getTitle() != null ? cover.getTitle() : year + " 우리의 문답";
        String subtitle = cover != null && cover.getSubtitle() != null
                ? cover.getSubtitle()
                : (year == currentYear ? "함께 써 내려가는 올해의 이야기" : "함께 채워 온 " + year + "년의 기억");
        String paletteKey = cover != null ? cover.getPaletteKey() : QnaBookCover.DEFAULT_PALETTE_KEY;
        String stickerKey = cover != null ? cover.getStickerKey() : null;
        String coverPhotoUrl = cover != null ? cover.getCoverPhotoUrl() : null;

        return new QnaBookSummaryResponse(
                year,
                status,
                title,
                subtitle,
                paletteKey,
                stickerKey,
                coverPhotoUrl,
                completedCount,
                Year.isLeap(year) ? 366 : 365,
                availableMonths,
                previews);
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }
}
