package com.dool.domain.travel.dto;

import com.dool.domain.travel.entity.TravelRegion;
import com.dool.domain.travel.entity.TravelRegionCover;
import java.time.LocalDateTime;

/** 포토 뷰 지역 대표 사진 변경 응답 (DL-67) */
public record RegionCoverResponse(
        TravelRegion region,
        Long photoId,
        String photoUrl,
        LocalDateTime updatedAt) {

    public static RegionCoverResponse of(TravelRegionCover cover) {
        return new RegionCoverResponse(
                cover.getRegion(),
                cover.getPhoto().getId(),
                cover.getPhoto().getPhotoUrl(),
                cover.getUpdatedAt());
    }
}
