package com.dool.domain.mypage.entity;

import com.dool.domain.pet.entity.Pet;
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
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 1년 서재 — 펫 5단계 성장 앨범용 레벨 도달 날짜 기록 (DL-84).
 * PetLeveledUpEvent 수신 시 각 레벨(Lv.2~5)에 처음 도달한 한국 날짜와 착용 소품을 기록한다.
 */
@Entity
@Table(
        name = "pet_growth_records",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_pet_growth_records_pet_level",
                columnNames = {"pet_id", "level"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PetGrowthRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pet_id", nullable = false)
    private Pet pet;

    @Column(nullable = false)
    private int level;

    @Column(name = "reached_date", nullable = false)
    private LocalDate reachedDate;

    @Column(length = 30)
    private String accessory;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private PetGrowthRecord(Pet pet, int level, LocalDate reachedDate, String accessory, LocalDateTime now) {
        this.pet = pet;
        this.level = level;
        this.reachedDate = reachedDate;
        this.accessory = accessory;
        this.createdAt = now;
    }

    public static PetGrowthRecord of(Pet pet, int level, LocalDate reachedDate, String accessory, LocalDateTime now) {
        return new PetGrowthRecord(pet, level, reachedDate, accessory, now);
    }
}
