package com.dool.domain.pet.entity;

import com.dool.domain.couple.entity.Couple;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 새 알을 받기 전에 키운 펫. 방에 함께 살거나 독립해서 성장 앨범에만 남는다 */
@Entity
@Table(name = "past_pets")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PastPet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PetSpecies species;

    @Column(length = 20)
    private String name;

    @Column(length = 30)
    private String accessory;

    @Column(nullable = false)
    private boolean inRoom;

    @ElementCollection
    @CollectionTable(name = "past_pet_stages", joinColumns = @JoinColumn(name = "past_pet_id"))
    @OrderBy("level")
    private List<PastPetStage> stages = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    private LocalDateTime retiredAt;

    private PastPet(Pet pet, boolean inRoom, List<PastPetStage> stages, LocalDateTime now) {
        this.couple = pet.getCouple();
        this.species = pet.getSpecies();
        this.name = pet.getName();
        this.accessory = pet.getAccessory();
        this.inRoom = inRoom;
        this.stages.addAll(stages);
        this.retiredAt = now;
    }

    public static PastPet of(Pet pet, boolean inRoom, List<PastPetStage> stages, LocalDateTime now) {
        return new PastPet(pet, inRoom, stages, now);
    }

    public void leaveRoom() {
        this.inRoom = false;
    }
}
