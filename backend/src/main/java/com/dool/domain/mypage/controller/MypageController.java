package com.dool.domain.mypage.controller;

import com.dool.domain.mypage.dto.MypageSummaryResponse;
import com.dool.domain.mypage.service.MypageProfileService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 마이페이지 프로필 · 1년 서재 · 펫 성장 앨범 · 계정 탈퇴 API (DL-84).
 */
@RestController
@RequestMapping("/api/mypage")
@RequiredArgsConstructor
public class MypageController {

    private final MypageProfileService mypageProfileService;

    /** 마이페이지 상단 요약 조회 (내 프로필, 연인, D-Day, 구독 상태, 1년 서재 요약) */
    @GetMapping
    public MypageSummaryResponse getSummary(@LoginUserId Long userId) {
        return mypageProfileService.getSummary(userId);
    }
}
