package com.dool.domain.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 비밀번호 찾기 코드 보내기. 이메일은 공백을 지우고 소문자로 바꾼 뒤 검사한다 */
public record ResetCodeRequest(
        @NotBlank @Email @Size(max = 100) String email) {

    public ResetCodeRequest {
        email = EmailNormalizer.normalize(email);
    }
}
