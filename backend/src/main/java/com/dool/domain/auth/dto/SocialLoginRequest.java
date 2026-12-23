package com.dool.domain.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 소셜 로그인. 앱이 각 회사 SDK로 로그인해서 받은 토큰을 보낸다.
 * 카카오·네이버는 access token, 구글은 ID token
 */
public record SocialLoginRequest(@NotBlank @Size(max = 4096) String token) {
}
