package com.dool.domain.auth.dto;

/** 로그인 토큰. 앱은 Authorization: Bearer {accessToken}으로 보낸다 */
public record TokenResponse(String accessToken) {
}
