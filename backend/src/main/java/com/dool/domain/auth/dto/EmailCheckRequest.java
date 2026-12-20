package com.dool.domain.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 이메일 중복 확인 (?email=). 이메일은 공백을 지우고 소문자로 바꾼 뒤 검사한다 */
public record EmailCheckRequest(
        @NotBlank @Email @Size(max = 100) String email) {

    public EmailCheckRequest {
        email = EmailNormalizer.normalize(email);
    }
}
