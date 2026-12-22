package com.dool.domain.pet.entity;

import com.dool.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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

/** 펫을 돌본 기록. 하루 쓰다듬기 횟수를 이걸로 센다 */
@Entity
@Table(
        name = "pet_logs",
        indexes = @Index(name = "idx_pet_logs_user_action_created", columnList = "user_id, action, created_at"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PetLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pet_id", nullable = false)
    private Pet pet;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PetAction action;

    /** 이때 오른 경험치 */
    @Column(nullable = false)
    private int exp;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private PetLog(Pet pet, User user, PetAction action, int exp, LocalDateTime now) {
        this.pet = pet;
        this.user = user;
        this.action = action;
        this.exp = exp;
        this.createdAt = now;
    }

    public static PetLog of(Pet pet, User user, PetAction action, int exp, LocalDateTime now) {
        return new PetLog(pet, user, action, exp, now);
    }
}
