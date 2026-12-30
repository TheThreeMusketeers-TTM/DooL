package com.dool.domain.pet.event;

/** 새 알을 받기 직전. 지금 펫의 성장 기록을 옮길 수 있게 알린다. inRoom이면 방에 함께 산다 */
public record PetRetiringEvent(Long petId, boolean inRoom) {
}
