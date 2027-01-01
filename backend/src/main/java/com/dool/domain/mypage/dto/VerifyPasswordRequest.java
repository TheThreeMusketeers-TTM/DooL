package com.dool.domain.mypage.dto;

import jakarta.validation.constraints.NotBlank;

/** 마이페이지 현재 비밀번호 확인 요청 (DL-120) */
public record VerifyPasswordRequest(
        @NotBlank String currentPassword) {
}
