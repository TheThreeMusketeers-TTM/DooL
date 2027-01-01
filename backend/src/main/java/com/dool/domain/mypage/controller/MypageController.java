package com.dool.domain.mypage.controller;

import com.dool.domain.mypage.dto.ChangePasswordRequest;
import com.dool.domain.mypage.dto.MypageSummaryResponse;
import com.dool.domain.mypage.dto.MypageSummaryResponse.MyProfile;
import com.dool.domain.mypage.dto.UpdateProfileRequest;
import com.dool.domain.mypage.dto.VerifyPasswordRequest;
import com.dool.domain.mypage.dto.WithdrawAccountRequest;
import com.dool.domain.mypage.dto.WithdrawAccountResponse;
import com.dool.domain.mypage.service.MypageAccountService;
import com.dool.domain.mypage.service.MypageProfileService;
import com.dool.global.auth.LoginUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * 마이페이지 프로필 · 1년 서재 · 펫 성장 앨범 · 계정 탈퇴 API (DL-84).
 */
@RestController
@RequestMapping("/api/mypage")
@RequiredArgsConstructor
public class MypageController {

    private final MypageProfileService mypageProfileService;
    private final MypageAccountService mypageAccountService;

    /** 마이페이지 상단 요약 조회 (내 프로필, 연인, D-Day, 구독 상태, 1년 서재 요약) */
    @GetMapping
    public MypageSummaryResponse getSummary(@LoginUserId Long userId) {
        return mypageProfileService.getSummary(userId);
    }

    /** 내 애칭 수정 */
    @PatchMapping("/profile")
    public MyProfile updateProfile(@LoginUserId Long userId, @Valid @RequestBody UpdateProfileRequest request) {
        return mypageProfileService.updateProfile(userId, request);
    }

    /** 이메일 회원 현재 비밀번호 확인 (DL-120 1단계) */
    @PostMapping("/password/verify")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void verifyPassword(
            @LoginUserId Long userId,
            @Valid @RequestBody VerifyPasswordRequest request) {
        mypageAccountService.verifyCurrentPassword(userId, request);
    }

    /** 이메일 회원 비밀번호 변경 (DL-120 2단계) */
    @PatchMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(
            @LoginUserId Long userId,
            @Valid @RequestBody ChangePasswordRequest request) {
        mypageAccountService.changePassword(userId, request);
    }

    /** 커플 연결 해제 및 회원 탈퇴 (확인 문구 "탈퇴합니다" 필수) */
    @DeleteMapping("/account")
    public WithdrawAccountResponse withdraw(
            @LoginUserId Long userId,
            @Valid @RequestBody WithdrawAccountRequest request) {
        return mypageAccountService.withdraw(userId, request);
    }
}
