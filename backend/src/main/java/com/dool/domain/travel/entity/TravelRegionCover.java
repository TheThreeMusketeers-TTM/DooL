package com.dool.domain.travel.entity;

import com.dool.domain.couple.entity.Couple;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
 * 포토 뷰 지도에서 특정 지역에 직접 지정한 대표 사진 매핑 (DL-67).
 * 커플당·지역당 최대 1건만 유지하며, 지정하지 않은 지역은 조회 시 최신 사진으로 자동 폴백한다.
 */
@Entity
@Table(
        name = "travel_region_covers",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_travel_region_covers_couple_region",
                columnNames = {"couple_id", "region"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TravelRegionCover {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TravelRegion region;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "photo_id", nullable = false)
    private TravelPhoto photo;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    private TravelRegionCover(Couple couple, TravelRegion region, TravelPhoto photo, LocalDateTime now) {
        this.couple = couple;
        this.region = region;
        this.photo = photo;
        this.updatedAt = now;
    }

    public static TravelRegionCover of(Couple couple, TravelRegion region, TravelPhoto photo, LocalDateTime now) {
        return new TravelRegionCover(couple, region, photo, now);
    }

    public void changePhoto(TravelPhoto photo, LocalDateTime now) {
        this.photo = photo;
        this.updatedAt = now;
    }
}
