package com.dool.domain.mypage.dto;

import com.dool.domain.qna.entity.QuestionCategory;
import com.dool.domain.qna.entity.QuestionType;
import java.time.LocalDate;
import java.util.List;

/**
 * 1년 서재 — 연도별 1일 1문답 책장 목록 항목 응답 (DL-84).
 */
public record QnaBookSummaryResponse(
        int year,
        String status,
        String title,
        String subtitle,
        String paletteKey,
        String stickerKey,
        String coverPhotoUrl,
        int completedCount,
        int totalTarget,
        List<Integer> availableMonths,
        List<PreviewEntry> previewEntries) {

    public record PreviewEntry(
            Long coupleQuestionId,
            int no,
            LocalDate date,
            QuestionCategory category,
            QuestionType type,
            String content) {
    }
}
