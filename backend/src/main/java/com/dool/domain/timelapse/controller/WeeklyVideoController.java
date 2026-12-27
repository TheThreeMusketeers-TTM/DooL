package com.dool.domain.timelapse.controller;

import com.dool.domain.timelapse.dto.WeeklyVideoResponse;
import com.dool.domain.timelapse.service.WeeklyVideoService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 이번 주 클립을 영상 하나로 합치기. 오래 걸려서 시작(POST)과 확인(GET)을 나눴다 */
@RestController
@RequestMapping("/api/timelapse/weekly-video")
@RequiredArgsConstructor
public class WeeklyVideoController {

    private final WeeklyVideoService weeklyVideoService;

    @PostMapping
    public WeeklyVideoResponse make(@LoginUserId Long userId) {
        return weeklyVideoService.make(userId);
    }

    @GetMapping("/{videoId}")
    public WeeklyVideoResponse get(@LoginUserId Long userId, @PathVariable String videoId) {
        return weeklyVideoService.get(userId, videoId);
    }
}
