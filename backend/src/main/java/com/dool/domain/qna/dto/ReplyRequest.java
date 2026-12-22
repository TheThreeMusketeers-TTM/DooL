package com.dool.domain.qna.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 답글 달기. 최대 120자, 빈 글은 안 된다 */
public record ReplyRequest(@NotBlank @Size(max = 120) String content) {
}
