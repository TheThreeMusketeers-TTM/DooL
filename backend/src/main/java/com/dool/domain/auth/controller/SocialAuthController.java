package com.dool.domain.auth.controller;

import com.dool.domain.auth.dto.SocialLoginRequest;
import com.dool.domain.auth.dto.SocialLoginResponse;
import com.dool.domain.auth.service.SocialAuthService;
import com.dool.domain.user.entity.Provider;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 소셜 로그인(처음이면 자동 가입). /api/auth/**는 토큰 없이 열려 있다 */
@RestController
@RequestMapping("/api/auth/social")
@RequiredArgsConstructor
public class SocialAuthController {

    private static final Map<String, Provider> PROVIDERS = Map.of(
            "kakao", Provider.KAKAO,
            "naver", Provider.NAVER,
            "google", Provider.GOOGLE);

    private final SocialAuthService socialAuthService;

    /** POST /api/auth/social/{kakao|naver|google} {"token": "..."} */
    @PostMapping("/{provider}")
    public SocialLoginResponse login(@PathVariable String provider, @Valid @RequestBody SocialLoginRequest request) {
        Provider found = PROVIDERS.get(provider);
        if (found == null) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        return socialAuthService.login(found, request.token().trim());
    }
}
