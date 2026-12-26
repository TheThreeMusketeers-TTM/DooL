package com.dool.domain.mypage.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.mypage.dto.QnaBookSummaryResponse;
import com.dool.domain.mypage.dto.QnaBookSummaryResponse.PreviewEntry;
import com.dool.domain.mypage.entity.QnaBookCover;
import com.dool.domain.mypage.repository.QnaBookCoverRepository;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.Year;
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

    private final CoupleRepository coupleRepository;
    private final CoupleQuestionRepository coupleQuestionRepository;
    private final AnswerRepository answerRepository;
    private final QnaBookCoverRepository qnaBookCoverRepository;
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
                .sorted(Comparator.reverseOrder())
                .toList();

        List<PreviewEntry> previews = yearQuestions.stream()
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
