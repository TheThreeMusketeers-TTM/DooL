package com.dool.domain.user.controller;

import com.dool.domain.user.dto.UserMeResponse;
import com.dool.domain.user.service.UserService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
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
}
