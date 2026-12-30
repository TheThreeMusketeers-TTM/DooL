package com.dool.domain.pet.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.time.LocalDate;

@Embeddable
public record PastPetStage(
        @Column(nullable = false) int level,
        LocalDate reachedDate,
        @Column(length = 30) String accessory) {
}
