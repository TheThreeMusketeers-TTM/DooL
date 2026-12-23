package com.dool.domain.user.controller;

import com.dool.domain.auth.dto.AgreementsRequest;
import com.dool.domain.user.dto.UserMeResponse;
import com.dool.domain.user.service.UserService;
import com.dool.global.auth.LoginUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    /** 내 정보 조회. 헤더에 Authorization: Bearer {토큰} 필요 */
    @GetMapping("/me")
    public UserMeResponse getMe(@LoginUserId Long userId) {
        return userService.getMe(userId);
    }

    /** 약관 동의 (소셜 첫 가입 뒤 약관 화면). 본문은 이메일 가입과 같은 {terms, privacy, marketing} */
    @PostMapping("/me/agreements")
    public UserMeResponse agreeTerms(@LoginUserId Long userId, @Valid @RequestBody AgreementsRequest request) {
        return userService.agreeTerms(userId, request);
    }
}
