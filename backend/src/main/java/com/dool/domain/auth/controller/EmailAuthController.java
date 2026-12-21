package com.dool.domain.auth.controller;

import com.dool.domain.auth.dto.EmailCheckRequest;
import com.dool.domain.auth.dto.EmailCheckResponse;
import com.dool.domain.auth.dto.LoginRequest;
import com.dool.domain.auth.dto.SignupRequest;
import com.dool.domain.auth.dto.TokenResponse;
import com.dool.domain.auth.service.EmailAuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** 이메일 가입·로그인. /api/auth/**는 토큰 없이 열려 있다 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class EmailAuthController {

    private final EmailAuthService emailAuthService;

    /** 이메일 중복 확인 */
    @GetMapping("/email/check")
    public EmailCheckResponse checkEmail(@Valid @ModelAttribute EmailCheckRequest request) {
        return emailAuthService.checkEmail(request.email());
    }

    /** 이메일 가입. 가입되면 바로 로그인 토큰을 준다 */
    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public TokenResponse signup(@Valid @RequestBody SignupRequest request) {
        return emailAuthService.signup(request);
    }

    /** 이메일 로그인 */
    @PostMapping("/login")
    public TokenResponse login(@Valid @RequestBody LoginRequest request) {
        return emailAuthService.login(request);
    }
}
