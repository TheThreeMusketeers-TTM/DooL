package com.dool.domain.qna.dto;

import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Question;
import com.dool.domain.qna.entity.QuestionCategory;
import com.dool.domain.qna.entity.QuestionType;
import java.time.LocalDate;

/**
 * 질문 하나와 두 사람의 답 (문답 쓰기 · 둘 다 답함 · 나만 답함 화면).
 * bothAnswered가 true일 때만 partner.answer가 채워진다
 */
public record QuestionDetailResponse(
        Long coupleQuestionId,
        int no,
        LocalDate date,
        QuestionCategory category,
        QuestionType type,
        String content,
        boolean bothAnswered,
        AnswerSideResponse me,
        AnswerSideResponse partner) {

    public static QuestionDetailResponse of(CoupleQuestion coupleQuestion, AnswerSideResponse me,
            AnswerSideResponse partner) {
        Question question = coupleQuestion.getQuestion();
        return new QuestionDetailResponse(
                coupleQuestion.getId(),
                coupleQuestion.getNo(),
                coupleQuestion.getDate(),
                question.getCategory(),
                question.getType(),
                question.getContent(),
                me.answered() && partner.answered(),
                me,
                partner);
    }
}
