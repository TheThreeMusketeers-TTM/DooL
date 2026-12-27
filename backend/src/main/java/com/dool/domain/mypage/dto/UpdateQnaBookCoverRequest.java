package com.dool.domain.mypage.dto;

/**
 * 1년 서재 — 연도별 1일 1문답 책 표지 꾸미기 저장 요청 (DL-84).
 * title·subtitle·stickerKey·coverPhotoUrl은 비워 보내면 기본값/없음으로 초기화된다.
 */
public record UpdateQnaBookCoverRequest(
        String title,
        String subtitle,
        String paletteKey,
        String stickerKey,
        String coverPhotoUrl) {
}
