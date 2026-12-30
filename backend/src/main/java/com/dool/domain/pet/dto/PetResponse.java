package com.dool.domain.pet.dto;

import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.service.PetGrowth;

/** kind는 알(Lv1)일 때 숨겨서 null. expToNext는 다 큰 펫이면 0. accessory는 씌운 소품 (없으면 null) */
public record PetResponse(
        String kind, String name, int level, int exp, int expToNext, int snacks, int strokesLeft, int snackFeedsLeft, String accessory) {

    public static PetResponse of(Pet pet, int strokesLeft, int snackFeedsLeft) {
        String kind = pet.isEgg() ? null : pet.getSpecies().name();
        return new PetResponse(
                kind, pet.getName(), pet.getLevel(), pet.getExp(),
                PetGrowth.expToNext(pet.getLevel()), pet.getSnacks(), strokesLeft, snackFeedsLeft, pet.getAccessory());
    }
}
