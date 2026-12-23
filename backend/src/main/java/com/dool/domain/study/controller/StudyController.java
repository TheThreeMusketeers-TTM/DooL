package com.dool.domain.study.controller;

import com.dool.domain.study.dto.StudyRoomResponse;
import com.dool.domain.study.dto.StudyWeekResponse;
import com.dool.domain.study.service.StudyService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/study")
@RequiredArgsConstructor
public class StudyController {

    private final StudyService studyService;

    @GetMapping("/room")
    public StudyRoomResponse getRoom(@LoginUserId Long userId) {
        return studyService.getRoom(userId);
    }

    @PostMapping("/start")
    public StudyRoomResponse start(@LoginUserId Long userId) {
        return studyService.start(userId);
    }

    @PostMapping("/stop")
    public StudyRoomResponse stop(@LoginUserId Long userId) {
        return studyService.stop(userId);
    }

    @GetMapping("/week")
    public StudyWeekResponse getWeek(@LoginUserId Long userId) {
        return studyService.getWeek(userId);
    }
}
