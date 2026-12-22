package com.dool.domain.qna.dto;

import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Question;
import com.dool.domain.qna.entity.QuestionCategory;
import com.dool.domain.qna.entity.QuestionType;
import java.time.LocalDate;

/**
 * 지난 문답 목록의 한 줄. date는 질문을 받은 날, bothAnsweredOn은 둘 다 답한 날(늦게 답한 사람의 날짜)이고
 * 아직 둘 다 안 답했으면 null이다. 누르면 status에 맞는 화면(둘 다 답함 / 나만 답함)으로 간다
 */
public record QnaHistoryItemResponse(
        Long coupleQuestionId,
        int no,
        LocalDate date,
        QuestionCategory category,
        QuestionType type,
        String content,
        AnswerState status,
        LocalDate bothAnsweredOn) {

    public static QnaHistoryItemResponse of(CoupleQuestion coupleQuestion, AnswerState status,
            LocalDate bothAnsweredOn) {
        Question question = coupleQuestion.getQuestion();
        return new QnaHistoryItemResponse(
                coupleQuestion.getId(),
                coupleQuestion.getNo(),
                coupleQuestion.getDate(),
                question.getCategory(),
                question.getType(),
                question.getContent(),
                status,
                bothAnsweredOn);
    }
}
