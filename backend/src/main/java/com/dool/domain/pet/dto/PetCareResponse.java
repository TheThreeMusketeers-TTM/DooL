package com.dool.domain.pet.dto;

import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.service.PetGrowth;

/** 쓰다듬기·간식 뒤의 펫 상태 */
public record PetCareResponse(int level, int exp, int expToNext, boolean leveledUp, int snacks, int strokesLeft, int snackFeedsLeft) {

    public static PetCareResponse of(Pet pet, boolean leveledUp, int strokesLeft, int snackFeedsLeft) {
        return new PetCareResponse(
                pet.getLevel(), pet.getExp(), PetGrowth.expToNext(pet.getLevel()), leveledUp, pet.getSnacks(), strokesLeft, snackFeedsLeft);
    }
}
