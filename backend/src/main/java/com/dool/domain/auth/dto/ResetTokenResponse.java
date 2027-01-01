package com.dool.domain.auth.dto;

/** 코드가 맞았을 때 주는 값. 새 비밀번호를 저장할 때 한 번만 쓸 수 있고, 로그인 토큰이 아니다 */
public record ResetTokenResponse(String resetToken) {
}
