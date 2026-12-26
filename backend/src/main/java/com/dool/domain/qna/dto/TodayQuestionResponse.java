package com.dool.domain.qna.dto;

import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Question;
import com.dool.domain.qna.entity.QuestionCategory;
import com.dool.domain.qna.entity.QuestionType;
import java.time.LocalDate;

/**
 * 오늘의 질문 카드 (기록 탭 홈). no는 커플별 번호(♡213)이고,
 * me와 partner는 각자 답했는지만 알려 준다.
 * remainingPokesToday는 내가 오늘(한국 시간) 문답에서 더 보낼 수 있는 콕 찌르기 수(0~3)
 */
public record TodayQuestionResponse(
        Long coupleQuestionId,
        int no,
        LocalDate date,
        QuestionCategory category,
        QuestionType type,
        String content,
        AnswerStatusResponse me,
        AnswerStatusResponse partner,
        int remainingPokesToday) {

    public static TodayQuestionResponse of(CoupleQuestion coupleQuestion, AnswerStatusResponse me,
            AnswerStatusResponse partner, int remainingPokesToday) {
        Question question = coupleQuestion.getQuestion();
        return new TodayQuestionResponse(
                coupleQuestion.getId(),
                coupleQuestion.getNo(),
                coupleQuestion.getDate(),
                question.getCategory(),
                question.getType(),
                question.getContent(),
                me,
                partner,
                remainingPokesToday);
    }
}
