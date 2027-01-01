package com.dool.domain.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/** 새 비밀번호 저장. 비밀번호 조건은 서비스에서 확인하고 INVALID_PASSWORD_FORMAT으로 알려 준다 */
public record PasswordResetRequest(
        @NotBlank String resetToken,
        @NotNull String newPassword) {
}
