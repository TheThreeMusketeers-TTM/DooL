package com.dool.domain.pet.dto;

/** 방이 꽉 찼을 때 독립시킬 펫. 함께 살던 펫이면 releaseId, 방금 다 큰 펫이면 releaseCurrent */
public record AdoptRequest(Long releaseId, Boolean releaseCurrent) {

    public boolean releasesCurrent() {
        return Boolean.TRUE.equals(releaseCurrent);
    }
}
