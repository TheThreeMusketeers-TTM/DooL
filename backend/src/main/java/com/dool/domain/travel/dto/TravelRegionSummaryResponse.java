package com.dool.domain.travel.dto;

import com.dool.domain.travel.entity.TravelRegion;
import java.time.LocalDate;

/**
 * 전국 지도 내 단일 지역 요약 정보 (DL-67).
 *
 * <ul>
 *   <li>grassLevel: 5단계 잔디 레벨 (0: 0회, 1: 1~2회, 2: 3~5회, 3: 6~9회, 4: 10회+)</li>
 *   <li>coverPhotoUrl: 포토 뷰 지도에 표시할 지역 대표 사진 (직접 지정 우선, 없으면 최신 사진 자동 폴백)</li>
 *   <li>latestLog: 지도 아래 미리보기 카드에 표시할 최신 여행 기록 1건 (원본 첨부 사진 유지)</li>
 * </ul>
 */
public record TravelRegionSummaryResponse(
        TravelRegion region,
        String name,
        String shortName,
        boolean visited,
        int visitCount,
        int grassLevel,
        LocalDate firstVisitedDate,
        LocalDate latestVisitedDate,
        int photoCount,
        Long coverPhotoId,
        String coverPhotoUrl,
        boolean customCover,
        TravelLogResponse latestLog) {
}
