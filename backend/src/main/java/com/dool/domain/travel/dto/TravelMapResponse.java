package com.dool.domain.travel.dto;

import java.util.List;

/** 전국 여행 지도 요약 및 발자취 달성률 응답 (DL-67) */
public record TravelMapResponse(
        int visitedCount,
        int totalCount,
        int progressPercent,
        String rankLabel,
        List<TravelRegionSummaryResponse> regions) {
}
