package com.dool.domain.qna.dto;

import jakarta.validation.constraints.Size;

/**
 * 답 쓰기·고치기. 글 질문은 content(최대 500자), 사진 질문은 photoUrl만 보낸다.
 * 질문 종류와 맞는지는 서비스에서 확인한다. 사진 업로드는 DL-50 이후라 지금은 주소 문자열만 받는다
 */
public record AnswerRequest(
        @Size(max = 500) String content,
        @Size(max = 500) String photoUrl) {
}
