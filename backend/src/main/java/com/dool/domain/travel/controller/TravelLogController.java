package com.dool.domain.travel.controller;

import com.dool.domain.travel.dto.TravelLogRequest;
import com.dool.domain.travel.dto.TravelLogResponse;
import com.dool.domain.travel.service.TravelLogService;
import com.dool.global.auth.LoginUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/travel/logs")
@RequiredArgsConstructor
public class TravelLogController {

    private final TravelLogService travelLogService;

    /** 여행 기록 등록 */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TravelLogResponse create(
            @LoginUserId Long userId,
            @Valid @RequestBody TravelLogRequest request) {
        return travelLogService.create(userId, request);
    }
}
