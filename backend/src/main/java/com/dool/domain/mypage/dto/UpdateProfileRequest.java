package com.dool.domain.mypage.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * 내 프로필(애칭) 수정 요청 (DL-84).
 * 백엔드 users.nickname 제약(공백 불가, 최대 8자)을 서비스에서 codePoint 기준으로 검증한다.
 */
public record UpdateProfileRequest(
        @NotBlank String nickname) {
}
