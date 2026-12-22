package com.dool.domain.qna.service;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.qna.dto.AnswerState;
import com.dool.domain.qna.dto.QnaHistoryItemResponse;
import com.dool.domain.qna.dto.QnaHistoryResponse;
import com.dool.domain.qna.dto.StreakResponse;
import com.dool.domain.qna.dto.WeekDayResponse;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.QuestionCategory;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 지난 문답 목록, 둘이 답한 질문 수(♡), 연속 기록과 이번 주 7일.
 * 따로 저장하지 않고 answers로 계산한다. "둘 다 답한 날"은 두 번째 사람이 답한 날(한국 시간)이다.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class QnaHistoryService {

    private static final int COUPLE_SIZE = 2;

    private final CoupleRepository coupleRepository;
    private final CoupleQuestionRepository coupleQuestionRepository;
    private final AnswerRepository answerRepository;
    private final Clock clock;

    /**
     * 지난 문답. 아무도 안 답한 질문은 빼고, category가 null이면 전체, year가 null이면 모든 해.
     * year는 질문을 받은 날(date)의 연도로 거른다 (1년 서재가 연도별로 쓸 수 있게)
     */
    public QnaHistoryResponse getHistory(Long userId, QuestionCategory category, Integer year) {
        Couple couple = findCouple(userId);
        Map<Long, List<Answer>> answersByQuestion = answersByQuestion(couple);
        List<CoupleQuestion> coupleQuestions = coupleQuestionRepository.findByCoupleIdOrderByNoDesc(couple.getId());

        int answeredTogether = (int) coupleQuestions.stream()
                .filter(cq -> answersOf(answersByQuestion, cq).size() >= COUPLE_SIZE)
                .count();
        List<QnaHistoryItemResponse> items = coupleQuestions.stream()
                .filter(cq -> !answersOf(answersByQuestion, cq).isEmpty())
                .filter(cq -> category == null || cq.getQuestion().getCategory() == category)
                .filter(cq -> year == null || cq.getDate().getYear() == year)
                .map(cq -> {
                    List<Answer> answers = answersOf(answersByQuestion, cq);
                    return QnaHistoryItemResponse.of(cq, stateOf(answers, userId), bothAnsweredOn(answers));
                })
                .toList();
        return new QnaHistoryResponse(answeredTogether, items);
    }

    /**
     * 연속 기록. 둘 다 답한 날을 하루로 세고, 하루라도 비면 끊긴다.
     * 오늘 아직 둘 다 안 답했으면 어제까지의 기록을 보여 준다 (어제도 비었으면 0)
     */
    public StreakResponse getStreak(Long userId) {
        Couple couple = findCouple(userId);
        LocalDate today = LocalDate.now(clock);
        Set<LocalDate> bothAnsweredDays = answersByQuestion(couple).values().stream()
                .map(QnaHistoryService::bothAnsweredOn)
                .filter(day -> day != null)
                .collect(Collectors.toSet());

        LocalDate day = bothAnsweredDays.contains(today) ? today : today.minusDays(1);
        int streak = 0;
        while (bothAnsweredDays.contains(day)) {
            streak++;
            day = day.minusDays(1);
        }

        LocalDate monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        List<WeekDayResponse> week = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            LocalDate date = monday.plusDays(i);
            week.add(new WeekDayResponse(
                    date, date.getDayOfWeek(), bothAnsweredDays.contains(date), date.equals(today)));
        }
        return new StreakResponse(streak, week);
    }

    private Map<Long, List<Answer>> answersByQuestion(Couple couple) {
        return answerRepository.findByCoupleId(couple.getId()).stream()
                .collect(Collectors.groupingBy(answer -> answer.getCoupleQuestion().getId()));
    }

    private static List<Answer> answersOf(Map<Long, List<Answer>> answersByQuestion, CoupleQuestion cq) {
        return answersByQuestion.getOrDefault(cq.getId(), List.of());
    }

    /** 답이 하나 이상 있는 질문의 상태 */
    private static AnswerState stateOf(List<Answer> answers, Long userId) {
        boolean mine = answers.stream().anyMatch(a -> a.getUser().getId().equals(userId));
        boolean theirs = answers.stream().anyMatch(a -> !a.getUser().getId().equals(userId));
        if (mine && theirs) {
            return AnswerState.BOTH;
        }
        return mine ? AnswerState.ME_ONLY : AnswerState.PARTNER_ONLY;
    }

    /** 둘 다 답한 날 = 늦게 답한 사람이 답한 날. 아직 둘 다 안 답했으면 null */
    private static LocalDate bothAnsweredOn(List<Answer> answers) {
        if (answers.size() < COUPLE_SIZE) {
            return null;
        }
        return answers.stream()
                .map(answer -> answer.getCreatedAt().toLocalDate())
                .max(LocalDate::compareTo)
                .orElseThrow();
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }
}
