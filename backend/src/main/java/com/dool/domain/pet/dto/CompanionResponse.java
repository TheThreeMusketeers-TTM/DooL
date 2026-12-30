package com.dool.domain.pet.dto;

import com.dool.domain.pet.entity.PastPet;
import com.dool.domain.pet.entity.PetSpecies;

/** 방에 함께 사는 다 큰 펫 */
public record CompanionResponse(Long id, PetSpecies kind, String name, String accessory) {

    public static CompanionResponse of(PastPet pet) {
        return new CompanionResponse(pet.getId(), pet.getSpecies(), pet.getName(), pet.getAccessory());
    }
}
