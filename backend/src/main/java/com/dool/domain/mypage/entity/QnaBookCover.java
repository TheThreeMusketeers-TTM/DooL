package com.dool.domain.mypage.entity;

import com.dool.domain.couple.entity.Couple;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 1년 서재 — 연도별 1일 1문답 책 표지 꾸미기 설정 (DL-84).
 * 커플당·연도당 최대 1건만 유지하며, 미설정 연도는 기본 팔레트·제목으로 조회된다.
 */
@Entity
@Table(
        name = "qna_book_covers",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_qna_book_covers_couple_year",
                columnNames = {"couple_id", "book_year"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class QnaBookCover {

    public static final int TITLE_MAX_LENGTH = 18;
    public static final int SUBTITLE_MAX_LENGTH = 30;
    public static final String DEFAULT_PALETTE_KEY = "lavender";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    @Column(name = "book_year", nullable = false)
    private int bookYear;

    @Column(length = TITLE_MAX_LENGTH)
    private String title;

    @Column(length = SUBTITLE_MAX_LENGTH)
    private String subtitle;

    @Column(name = "palette_key", nullable = false, length = 20)
    private String paletteKey;

    @Column(name = "sticker_key", length = 20)
    private String stickerKey;

    @Column(name = "cover_photo_url", length = 500)
    private String coverPhotoUrl;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    private QnaBookCover(
            Couple couple,
            int bookYear,
            String title,
            String subtitle,
            String paletteKey,
            String stickerKey,
            String coverPhotoUrl,
            LocalDateTime now) {
        this.couple = couple;
        this.bookYear = bookYear;
        this.title = title;
        this.subtitle = subtitle;
        this.paletteKey = paletteKey;
        this.stickerKey = stickerKey;
        this.coverPhotoUrl = coverPhotoUrl;
        this.updatedAt = now;
    }

    public static QnaBookCover of(
            Couple couple,
            int bookYear,
            String title,
            String subtitle,
            String paletteKey,
            String stickerKey,
            String coverPhotoUrl,
            LocalDateTime now) {
        return new QnaBookCover(
                couple, bookYear, title, subtitle, paletteKey, stickerKey, coverPhotoUrl, now);
    }

    public void update(
            String title,
            String subtitle,
            String paletteKey,
            String stickerKey,
            String coverPhotoUrl,
            LocalDateTime now) {
        this.title = title;
        this.subtitle = subtitle;
        this.paletteKey = paletteKey;
        this.stickerKey = stickerKey;
        this.coverPhotoUrl = coverPhotoUrl;
        this.updatedAt = now;
    }
}
