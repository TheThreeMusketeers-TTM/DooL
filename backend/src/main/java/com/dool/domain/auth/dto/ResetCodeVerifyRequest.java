package com.dool.domain.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 비밀번호 찾기 코드 확인. 숫자 6자리가 아니면 틀린 횟수에 넣지 않고 INVALID_INPUT으로 돌려준다 */
public record ResetCodeVerifyRequest(
        @NotBlank @Email @Size(max = 100) String email,
        @NotNull @Pattern(regexp = "[0-9]{6}") String code) {

    public ResetCodeVerifyRequest {
        email = EmailNormalizer.normalize(email);
    }
}
