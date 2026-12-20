package com.dool.domain.couple.controller;

import com.dool.domain.couple.dto.StartDateRequest;
import com.dool.domain.couple.dto.StartDateResponse;
import com.dool.domain.couple.service.StartDateService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/couples")
@RequiredArgsConstructor
public class StartDateController {

    private final StartDateService startDateService;

    /** 연결 전 사귄 날 저장 (사귄 날짜 화면). 비우려면 startDate를 null로 보낸다 */
    @PutMapping("/start-date")
    public StartDateResponse saveMyStartDate(@LoginUserId Long userId, @RequestBody StartDateRequest request) {
        return startDateService.saveMyStartDate(userId, request.startDate());
    }
}
