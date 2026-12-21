package com.dool.domain.auth.dto;

import jakarta.validation.constraints.NotBlank;

/** 이메일 로그인. 이메일은 공백을 지우고 소문자로 바꾼 뒤 검사한다 */
public record LoginRequest(
        @NotBlank String email,
        @NotBlank String password) {

    public LoginRequest {
        email = EmailNormalizer.normalize(email);
    }
}
