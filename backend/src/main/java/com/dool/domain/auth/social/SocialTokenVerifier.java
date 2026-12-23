package com.dool.domain.auth.social;

import com.dool.domain.auth.social.SocialApiClient.GoogleTokenInfo;
import com.dool.domain.auth.social.SocialApiClient.KakaoTokenInfo;
import com.dool.domain.auth.social.SocialApiClient.NaverProfile;
import com.dool.domain.user.entity.Provider;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 앱이 보낸 소셜 토큰이 진짜이고 우리 앱 것인지 확인하고, 그 회사의 회원 번호(provider_id)를 꺼낸다.
 * - 카카오: access token → app_id가 KAKAO_APP_ID와 같아야 한다
 * - 구글: ID token → aud가 GOOGLE_CLIENT_ID 중 하나, iss가 구글, 만료 전이어야 한다
 * - 네이버: access token → 진짜 토큰인지만 확인한다. Client Secret 없이 어느 앱 토큰인지 알려 주는 공개 API가 없다
 * 확인에 실패한 이유는 응답에 드러내지 않고(INVALID_SOCIAL_TOKEN 하나) 로그에만 남긴다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SocialTokenVerifier {

    private static final Set<String> GOOGLE_ISSUERS = Set.of("accounts.google.com", "https://accounts.google.com");

    private final SocialApiClient socialApiClient;
    private final SocialProperties properties;
    private final Clock clock;

    /** @return 그 회사의 회원 번호 */
    public String verify(Provider provider, String token) {
        return switch (provider) {
            case KAKAO -> verifyKakao(token);
            case NAVER -> verifyNaver(token);
            case GOOGLE -> verifyGoogle(token);
            case EMAIL -> throw new BusinessException(ErrorCode.INVALID_INPUT);
        };
    }

    private String verifyKakao(String accessToken) {
        if (!properties.hasKakaoAppId()) {
            throw new BusinessException(ErrorCode.SOCIAL_LOGIN_NOT_CONFIGURED);
        }
        KakaoTokenInfo info = socialApiClient.kakaoTokenInfo(accessToken);
        if (info.id() == null) {
            throw rejected("kakao: id 없음");
        }
        if (info.appId() == null || !properties.kakaoAppId().trim().equals(String.valueOf(info.appId()))) {
            throw rejected("kakao: 다른 앱 토큰 app_id=" + info.appId());
        }
        return String.valueOf(info.id());
    }

    private String verifyNaver(String accessToken) {
        NaverProfile profile = socialApiClient.naverProfile(accessToken);
        if (!"00".equals(profile.resultcode()) || profile.response() == null || isBlank(profile.response().id())) {
            throw rejected("naver: resultcode=" + profile.resultcode());
        }
        return profile.response().id();
    }

    private String verifyGoogle(String idToken) {
        Set<String> clientIds = properties.googleClientIdSet();
        if (clientIds.isEmpty()) {
            throw new BusinessException(ErrorCode.SOCIAL_LOGIN_NOT_CONFIGURED);
        }
        if (!looksLikeJwt(idToken)) {
            // 구글 tokeninfo는 모양이 깨진 토큰에 500을 주기도 해서, 서버 장애(502)로 보이지 않게 먼저 거른다
            throw rejected("google: JWT 모양이 아님");
        }
        GoogleTokenInfo info = socialApiClient.googleTokenInfo(idToken);
        if (info.aud() == null || !clientIds.contains(info.aud())) {
            throw rejected("google: 다른 앱 토큰 aud=" + info.aud());
        }
        if (!GOOGLE_ISSUERS.contains(info.iss())) {
            throw rejected("google: iss=" + info.iss());
        }
        if (isBlank(info.sub())) {
            throw rejected("google: sub 없음");
        }
        if (isExpired(info.exp())) {
            throw rejected("google: 만료 exp=" + info.exp());
        }
        return info.sub();
    }

    /** 헤더.본문.서명 세 부분이 base64url이고, 헤더가 JSON 객체인지 (서명 검증은 구글이 한다) */
    private static boolean looksLikeJwt(String token) {
        String[] parts = token.split("\\.", -1);
        if (parts.length != 3 || parts[0].isEmpty() || parts[1].isEmpty() || parts[2].isEmpty()) {
            return false;
        }
        try {
            String header = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8).trim();
            Base64.getUrlDecoder().decode(parts[1]);
            Base64.getUrlDecoder().decode(parts[2]);
            return header.startsWith("{") && header.endsWith("}");
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private boolean isExpired(String exp) {
        try {
            return !Instant.ofEpochSecond(Long.parseLong(exp)).isAfter(clock.instant());
        } catch (NumberFormatException | NullPointerException e) {
            return true;
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static BusinessException rejected(String reason) {
        log.info("소셜 토큰 거부: {}", reason);
        return new BusinessException(ErrorCode.INVALID_SOCIAL_TOKEN);
    }
}
