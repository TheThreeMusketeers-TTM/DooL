package com.dool.domain.qna.dto;

import com.dool.domain.user.entity.User;

/** 한 사람의 답 상태. 답 내용은 여기 없고, 둘 다 답한 뒤 답 조회(DL-44)에서 준다 */
public record AnswerStatusResponse(Long userId, String nickname, boolean answered) {

    public static AnswerStatusResponse of(User user, boolean answered) {
        return new AnswerStatusResponse(user.getId(), user.getNickname(), answered);
    }
}
