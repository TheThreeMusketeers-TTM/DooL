package com.dool.domain.travel.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 여행 기록에 첨부된 개별 사진.
 * 순서(sort_order)는 0부터 시작하며, 고유 id는 지역 대표 사진 선택(DL-67)에도 쓰인다.
 */
@Entity
@Table(
        name = "travel_photos",
        indexes = @Index(
                name = "idx_travel_photos_log_order",
                columnList = "travel_log_id, sort_order"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TravelPhoto {

    public static final int MAX_URL_LENGTH = 500;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "travel_log_id", nullable = false)
    private TravelLog travelLog;

    /** 업로드된 사진 주소 (/files/images/... 또는 S3 URL) */
    @Column(name = "photo_url", nullable = false, length = MAX_URL_LENGTH)
    private String photoUrl;

    /** 사진 표시 순서 (0부터 시작) */
    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private TravelPhoto(TravelLog travelLog, String photoUrl, int sortOrder, LocalDateTime now) {
        this.travelLog = travelLog;
        this.photoUrl = photoUrl;
        this.sortOrder = sortOrder;
        this.createdAt = now;
    }

    static TravelPhoto of(TravelLog travelLog, String photoUrl, int sortOrder, LocalDateTime now) {
        return new TravelPhoto(travelLog, photoUrl, sortOrder, now);
    }

    void updateSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}
