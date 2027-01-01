package com.dool.domain.mypage.dto;

import jakarta.validation.constraints.NotBlank;

/** 마이페이지 이메일 회원 비밀번호 변경 요청 (DL-120) */
public record ChangePasswordRequest(
        @NotBlank String currentPassword,
        @NotBlank String newPassword) {
}
