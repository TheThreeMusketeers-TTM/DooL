package com.dool.domain.travel.controller;

import com.dool.domain.travel.dto.RegionCoverRequest;
import com.dool.domain.travel.dto.RegionCoverResponse;
import com.dool.domain.travel.dto.TravelMapResponse;
import com.dool.domain.travel.dto.TravelStampBookResponse;
import com.dool.domain.travel.entity.TravelRegion;
import com.dool.domain.travel.service.TravelMapService;
import com.dool.global.auth.LoginUserId;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/travel")
@RequiredArgsConstructor
public class TravelMapController {

    private final TravelMapService travelMapService;

    /** 전국 19개 지역 지도 요약 및 달성률 조회 */
    @GetMapping("/map")
    public TravelMapResponse getMap(@LoginUserId Long userId) {
        return travelMapService.getMap(userId);
    }

    /** 전국 19개 지역 스탬프 도감 조회 */
    @GetMapping("/stamps")
    public TravelStampBookResponse getStamps(@LoginUserId Long userId) {
        return travelMapService.getStamps(userId);
    }

    /** 포토 뷰 지역 대표 사진 지정·변경 */
    @PutMapping("/regions/{region}/cover")
    public RegionCoverResponse updateRegionCover(
            @LoginUserId Long userId,
            @PathVariable String region,
            @Valid @RequestBody RegionCoverRequest request) {
        TravelRegion parsedRegion = parseRegion(region);
        return travelMapService.updateRegionCover(userId, parsedRegion, request.photoId());
    }

    private static TravelRegion parseRegion(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        try {
            return TravelRegion.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
    }
}
