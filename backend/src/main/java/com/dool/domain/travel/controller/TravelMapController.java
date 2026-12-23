package com.dool.domain.travel.controller;

import com.dool.domain.travel.dto.TravelMapResponse;
import com.dool.domain.travel.dto.TravelStampBookResponse;
import com.dool.domain.travel.service.TravelMapService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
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
}
