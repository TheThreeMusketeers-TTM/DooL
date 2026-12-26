package com.dool.domain.mypage.dto;

/**
 * 커플 연결 해제 및 회원 탈퇴 응답 (DL-84).
 */
public record WithdrawAccountResponse(
        Long withdrawnUserId,
        boolean coupleUnlinked,
        boolean partnerRetained) {
}
