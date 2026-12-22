package com.dool.domain.qna.dto;

import com.dool.domain.qna.entity.Reply;
import java.time.LocalDateTime;

/** 답글 하나. userId로 누가 단 답글인지 구분한다 */
public record ReplyResponse(Long id, Long answerId, Long userId, String content, LocalDateTime createdAt) {

    public static ReplyResponse of(Reply reply) {
        return new ReplyResponse(
                reply.getId(),
                reply.getAnswer().getId(),
                reply.getUser().getId(),
                reply.getContent(),
                reply.getCreatedAt());
    }
}
