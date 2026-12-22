package com.dool.domain.qna.dto;

import com.dool.domain.qna.entity.Answer;
import com.dool.domain.user.entity.User;

/**
 * 질문 화면의 한 사람 칸. answered는 답했는지, answer는 보여 줘도 될 때만 채운다.
 * 상대 답은 둘 다 답하기 전에는 answered만 true이고 answer는 null이다
 */
public record AnswerSideResponse(Long userId, String nickname, boolean answered, AnswerResponse answer) {

    public static AnswerSideResponse of(User user, Answer answer, boolean visible) {
        return new AnswerSideResponse(
                user.getId(),
                user.getNickname(),
                answer != null,
                answer != null && visible ? AnswerResponse.of(answer) : null);
    }
}
