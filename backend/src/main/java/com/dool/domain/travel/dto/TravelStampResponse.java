package com.dool.domain.travel.dto;

import com.dool.domain.travel.entity.TravelRegion;
import java.time.LocalDate;

/** 지역 스탬프 도감의 단일 지역 항목 (DL-67) */
public record TravelStampResponse(
        TravelRegion region,
        String name,
        String shortName,
        boolean acquired,
        int visitCount,
        int grassLevel,
        LocalDate firstVisitedDate,
        LocalDate latestVisitedDate,
        String coverPhotoUrl) {
}
