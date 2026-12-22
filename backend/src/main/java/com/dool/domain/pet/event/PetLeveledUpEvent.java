package com.dool.domain.pet.event;

/** 펫 레벨이 올랐을 때 나간다. 알림(Epic 7)이 생기면 이걸 받아서 보낸다 */
public record PetLeveledUpEvent(Long coupleId, Long petId, int level) {
}
