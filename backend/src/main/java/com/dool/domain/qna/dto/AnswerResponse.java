package com.dool.domain.qna.dto;

import com.dool.domain.qna.entity.Answer;
import java.time.LocalDateTime;

/** 답 하나. edited가 true면 앱이 "수정됨"을 보여 준다 */
public record AnswerResponse(
        Long id,
        String content,
        String photoUrl,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        boolean edited) {

    public static AnswerResponse of(Answer answer) {
        return new AnswerResponse(
                answer.getId(),
                answer.getContent(),
                answer.getPhotoUrl(),
                answer.getCreatedAt(),
                answer.getUpdatedAt(),
                answer.isEdited());
    }
}
