package com.dool.domain.timelapse.controller;

import com.dool.domain.timelapse.dto.ClipRequest;
import com.dool.domain.timelapse.dto.ClipResponse;
import com.dool.domain.timelapse.dto.TodayClipsResponse;
import com.dool.domain.timelapse.dto.WeekClipsResponse;
import com.dool.domain.timelapse.service.ClipService;
import com.dool.global.auth.LoginUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** 타임랩스 클립. 커플로 연결된 사람만 쓸 수 있다 */
@RestController
@RequestMapping("/api/timelapse/clips")
@RequiredArgsConstructor
public class ClipController {

    private final ClipService clipService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ClipResponse upload(@LoginUserId Long userId, @Valid @RequestBody ClipRequest request) {
        return clipService.upload(userId, request);
    }

    @GetMapping("/today")
    public TodayClipsResponse getToday(@LoginUserId Long userId) {
        return clipService.getToday(userId);
    }

    @GetMapping("/week")
    public WeekClipsResponse getThisWeek(@LoginUserId Long userId) {
        return clipService.getThisWeek(userId);
    }
}
