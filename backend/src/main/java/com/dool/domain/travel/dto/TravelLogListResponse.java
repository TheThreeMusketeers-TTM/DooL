package com.dool.domain.travel.dto;

import com.dool.domain.travel.entity.TravelRegion;
import java.util.List;

/**
 * 여행 기록 목록 조회 응답.
 * 전체 조회일 때는 region이 null이고, 특정 지역 조회(?region=SEOUL)일 때는 해당 지역이 채워진다.
 */
public record TravelLogListResponse(
        TravelRegion region,
        int totalCount,
        List<TravelLogResponse> logs) {
}
