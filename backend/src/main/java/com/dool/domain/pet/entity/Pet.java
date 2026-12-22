package com.dool.domain.pet.entity;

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
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 커플의 펫. 커플마다 한 마리이고 Lv1 알로 시작한다 */
@Entity
@Table(name = "pets")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Pet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false, unique = true)
    private Couple couple;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PetSpecies species;

    /** 알이 깬 뒤 짓는다 */
    @Column(length = 20)
    private String name;

    @Column(nullable = false)
    private int level;

    @Column(nullable = false)
    private int exp;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private Pet(Couple couple, PetSpecies species, LocalDateTime now) {
        this.couple = couple;
        this.species = species;
        this.level = 1;
        this.exp = 0;
        this.createdAt = now;
    }

    public static Pet egg(Couple couple, PetSpecies species, LocalDateTime now) {
        return new Pet(couple, species, now);
    }
}
