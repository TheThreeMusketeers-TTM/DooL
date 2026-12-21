package com.dool.domain.auth.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * 이메일 가입. 이메일은 공백을 지우고 소문자로 바꾼 뒤 검사한다.
 * 비밀번호 조건(영문+숫자 8자 이상)은 서비스에서 확인하고 INVALID_PASSWORD_FORMAT으로 알려 준다
 */
public record SignupRequest(
        @NotBlank @Email @Size(max = 100) String email,
        @NotNull String password,
        @NotNull @Valid AgreementsRequest agreements) {

    public SignupRequest {
        email = EmailNormalizer.normalize(email);
    }
}
