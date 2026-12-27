package com.dool.domain.mypage.dto;

import com.dool.domain.qna.entity.QuestionCategory;
import com.dool.domain.qna.entity.QuestionType;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 1년 서재 — 특정 연도 1일 1문답 책 열람 응답 (DL-84).
 * 월별 필터(?month=1..12)를 지원하며, 둘 다 답한 문답에 한해 상대방 답변과 댓글을 공개한다.
 */
public record QnaBookDetailResponse(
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
        Integer selectedMonth,
        List<BookEntry> entries) {

    public record BookEntry(
            Long coupleQuestionId,
            int no,
            LocalDate date,
            QuestionCategory category,
            QuestionType type,
            String content,
            boolean bothAnswered,
            boolean partnerAnswered,
            AnswerEntry myAnswer,
            AnswerEntry partnerAnswer,
            List<ReplyEntry> replies) {
    }

    public record AnswerEntry(
            Long answerId,
            String authorName,
            String content,
            String photoUrl,
            LocalDateTime createdAt,
            boolean edited) {
    }

    public record ReplyEntry(
            Long replyId,
            Long answerId,
            Long authorId,
            String authorName,
            boolean mine,
            String content,
            LocalDateTime createdAt) {
    }
}
