package com.dool.domain.travel.controller;

import com.dool.domain.travel.dto.TravelLogListResponse;
import com.dool.domain.travel.dto.TravelLogRequest;
import com.dool.domain.travel.dto.TravelLogResponse;
import com.dool.domain.travel.entity.TravelRegion;
import com.dool.domain.travel.service.TravelLogService;
import com.dool.global.auth.LoginUserId;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/travel/logs")
@RequiredArgsConstructor
public class TravelLogController {

    private final TravelLogService travelLogService;

    /** 여행 기록 목록 조회 (region 생략 시 전체, 지정 시 해당 지역만 방문일 최신순) */
    @GetMapping
    public TravelLogListResponse getLogs(
            @LoginUserId Long userId,
            @RequestParam(required = false) String region) {
        TravelRegion parsedRegion = parseOptionalRegion(region);
        return travelLogService.getLogs(userId, parsedRegion);
    }

    /** 여행 기록 단건 상세 조회 */
    @GetMapping("/{logId}")
    public TravelLogResponse getLog(
            @LoginUserId Long userId,
            @PathVariable Long logId) {
        return travelLogService.getLog(userId, logId);
    }

    /** 여행 기록 등록 */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TravelLogResponse create(
            @LoginUserId Long userId,
            @Valid @RequestBody TravelLogRequest request) {
        return travelLogService.create(userId, request);
    }

    /** 여행 기록 수정 */
    @PatchMapping("/{logId}")
    public TravelLogResponse update(
            @LoginUserId Long userId,
            @PathVariable Long logId,
            @Valid @RequestBody TravelLogRequest request) {
        return travelLogService.update(userId, logId, request);
    }

    /** 여행 기록 삭제 */
    @DeleteMapping("/{logId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @LoginUserId Long userId,
            @PathVariable Long logId) {
        travelLogService.delete(userId, logId);
    }

    private static TravelRegion parseOptionalRegion(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return TravelRegion.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
    }
}
