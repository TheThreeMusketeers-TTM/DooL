package com.dool.domain.pet.entity;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.pet.service.PetGrowth;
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

    /** 씌운 펫 소품 (예: RIBBON). 없으면 null */
    @Column(length = 30)
    private String accessory;

    /** 커플이 함께 쓰는 간식 수 */
    @Column(nullable = false)
    private int snacks;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    private Pet(Couple couple, PetSpecies species, LocalDateTime now) {
        this.couple = couple;
        this.species = species;
        this.level = 1;
        this.exp = 0;
        this.snacks = 0;
        this.createdAt = now;
    }

    public static Pet egg(Couple couple, PetSpecies species, LocalDateTime now) {
        return new Pet(couple, species, now);
    }

    public boolean isGrown() {
        return level >= PetGrowth.MAX_LEVEL;
    }

    /** 같은 행을 새 알로 되돌린다. 간식은 커플 것이라 남긴다 */
    public void restartAsEgg(PetSpecies species, LocalDateTime now) {
        this.species = species;
        this.name = null;
        this.level = 1;
        this.exp = 0;
        this.accessory = null;
        this.createdAt = now;
    }

    public boolean isEgg() {
        return level <= 1;
    }

    /** 경험치를 더한다. 넘치면 레벨이 오르고 남는 경험치는 다음 레벨로 넘긴다. 레벨이 올랐으면 true */
    public boolean addExp(int amount) {
        if (level >= PetGrowth.MAX_LEVEL) {
            return false;
        }
        int before = level;
        exp += amount;
        while (level < PetGrowth.MAX_LEVEL && exp >= PetGrowth.expToNext(level)) {
            exp -= PetGrowth.expToNext(level);
            level++;
        }
        if (level >= PetGrowth.MAX_LEVEL) {
            exp = 0;
        }
        return level > before;
    }

    public void addSnacks(int amount) {
        snacks += amount;
    }

    public void useSnack() {
        snacks--;
    }

    public void equipAccessory(String accessory) {
        this.accessory = accessory;
    }

    public void rename(String name) {
        this.name = name;
    }
}
