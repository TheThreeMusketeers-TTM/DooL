package com.dool.domain.mypage.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * 커플 연결 해제 및 회원 탈퇴 요청 (DL-84).
 * 실수 방지를 위해 프론트 2단계 확인 문구("탈퇴합니다")를 서버에서도 검증한다.
 */
public record WithdrawAccountRequest(
        @NotBlank String confirmText) {
}
