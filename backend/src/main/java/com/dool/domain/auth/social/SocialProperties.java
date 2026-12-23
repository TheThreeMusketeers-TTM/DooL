package com.dool.domain.auth.social;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 소셜 로그인 설정 (application.yml의 social.*). Client Secret 없이 공개 ID만 쓴다.
 * 값은 환경 변수나 backend/.env로 넣는다 (KAKAO_APP_ID, GOOGLE_CLIENT_ID).
 *
 * @param kakaoAppId      카카오 앱 ID(숫자). 받은 토큰의 app_id와 같아야 한다
 * @param googleClientIds 구글 OAuth 클라이언트 ID. 쉼표로 여러 개. 받은 ID token의 aud가 이 중 하나여야 한다
 */
@ConfigurationProperties("social")
public record SocialProperties(String kakaoAppId, String googleClientIds) {

    public boolean hasKakaoAppId() {
        return kakaoAppId != null && !kakaoAppId.isBlank();
    }

    public Set<String> googleClientIdSet() {
        if (googleClientIds == null) {
            return Set.of();
        }
        return Arrays.stream(googleClientIds.split(","))
                .map(String::trim)
                .filter(id -> !id.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
    }
}
