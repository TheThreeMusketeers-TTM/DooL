package com.dool.domain.couple.controller;

import com.dool.domain.couple.dto.ConnectRequest;
import com.dool.domain.couple.dto.CoupleStatusResponse;
import com.dool.domain.couple.dto.InviteCodeResponse;
import com.dool.domain.couple.service.CoupleService;
import com.dool.global.auth.LoginUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/couples")
@RequiredArgsConstructor
public class CoupleController {

    private final CoupleService coupleService;

    /** 내 초대 코드 받기. 쓸 수 있는 코드가 있으면 그 코드를, 없으면 새 코드를 준다 */
    @PostMapping("/invite-code")
    public InviteCodeResponse getOrIssueMyCode(@LoginUserId Long userId) {
        return coupleService.getOrIssueMyCode(userId);
    }

    /** 상대 코드로 연결하기 */
    @PostMapping("/connect")
    public CoupleStatusResponse connect(@LoginUserId Long userId, @Valid @RequestBody ConnectRequest request) {
        return coupleService.connect(userId, request.code());
    }

    /** 내 커플 상태 */
    @GetMapping("/me")
    public CoupleStatusResponse getMyStatus(@LoginUserId Long userId) {
        return coupleService.getMyStatus(userId);
    }
}
