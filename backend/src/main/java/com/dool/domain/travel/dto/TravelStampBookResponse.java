package com.dool.domain.travel.dto;

import java.util.List;

/** 전국 19개 지역 스탬프 도감 응답 (DL-67) */
public record TravelStampBookResponse(
        int visitedCount,
        int totalCount,
        int progressPercent,
        String rankLabel,
        List<TravelStampResponse> stamps) {
}
