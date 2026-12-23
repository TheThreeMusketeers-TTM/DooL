package com.dool.domain.travel.dto;

import com.dool.domain.travel.entity.TravelPhoto;

/** 여행 기록 첨부 사진 응답 */
public record TravelPhotoResponse(
        Long id,
        String photoUrl,
        int sortOrder) {

    public static TravelPhotoResponse of(TravelPhoto photo) {
        return new TravelPhotoResponse(
                photo.getId(),
                photo.getPhotoUrl(),
                photo.getSortOrder());
    }
}
