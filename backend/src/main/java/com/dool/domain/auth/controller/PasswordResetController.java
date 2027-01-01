package com.dool.domain.auth.controller;

import com.dool.domain.auth.dto.PasswordResetRequest;
import com.dool.domain.auth.dto.ResetCodeRequest;
import com.dool.domain.auth.dto.ResetCodeVerifyRequest;
import com.dool.domain.auth.dto.ResetTokenResponse;
import com.dool.domain.auth.service.PasswordResetService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** 비밀번호 찾기. /api/auth/**는 토큰 없이 열려 있다 */
@RestController
@RequestMapping("/api/auth/password-reset")
@RequiredArgsConstructor
public class PasswordResetController {

    private final PasswordResetService passwordResetService;

    /** 인증 코드 보내기. 가입하지 않은 이메일이어도 똑같이 204 */
    @PostMapping("/code")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void sendCode(@Valid @RequestBody ResetCodeRequest request) {
        passwordResetService.sendCode(request.email());
    }

    /** 인증 코드 확인 */
    @PostMapping("/verify")
    public ResetTokenResponse verify(@Valid @RequestBody ResetCodeVerifyRequest request) {
        return passwordResetService.verifyCode(request.email(), request.code());
    }

    /** 새 비밀번호 저장 */
    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset(@Valid @RequestBody PasswordResetRequest request) {
        passwordResetService.resetPassword(request);
    }
}
