package com.dool.domain.auth.social;

import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Duration;
import java.util.function.Supplier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

/**
 * 카카오·네이버·구글 서버에 토큰을 보내 확인 결과를 받아 온다. 받은 값이 우리 앱 것인지는 SocialTokenVerifier가 따진다.
 * 회사 서버가 4xx면 토큰이 잘못된 것(INVALID_SOCIAL_TOKEN), 5xx나 연결 실패면 SOCIAL_PROVIDER_ERROR.
 * 테스트에서는 이 클래스만 가짜로 바꾼다.
 */
@Component
public class SocialApiClient {

    private static final Duration TIMEOUT = Duration.ofSeconds(3);
    private static final String KAKAO_TOKEN_INFO = "https://kapi.kakao.com/v1/user/access_token_info";
    private static final String NAVER_PROFILE = "https://openapi.naver.com/v1/nid/me";
    private static final String GOOGLE_TOKEN_INFO = "https://oauth2.googleapis.com/tokeninfo?id_token={idToken}";

    private final RestClient restClient;

    public SocialApiClient() {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(TIMEOUT);
        requestFactory.setReadTimeout(TIMEOUT);
        this.restClient = RestClient.builder().requestFactory(requestFactory).build();
    }

    /** 카카오 access token 정보. 토큰을 발급한 앱의 ID(app_id)와 회원 번호(id) */
    public KakaoTokenInfo kakaoTokenInfo(String accessToken) {
        return call(() -> restClient.get().uri(KAKAO_TOKEN_INFO)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .retrieve()
                .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> invalidToken())
                .onStatus(HttpStatusCode::is5xxServerError, (req, res) -> providerError())
                .body(KakaoTokenInfo.class));
    }

    /** 네이버 회원 프로필. 토큰이 진짜면 resultcode "00"과 회원 번호(response.id) */
    public NaverProfile naverProfile(String accessToken) {
        return call(() -> restClient.get().uri(NAVER_PROFILE)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .retrieve()
                .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> invalidToken())
                .onStatus(HttpStatusCode::is5xxServerError, (req, res) -> providerError())
                .body(NaverProfile.class));
    }

    /** 구글 ID token 정보. 구글이 서명과 만료를 확인하고, 받는 쪽(aud)·발급자(iss)·회원 번호(sub)를 돌려준다 */
    public GoogleTokenInfo googleTokenInfo(String idToken) {
        return call(() -> restClient.get().uri(GOOGLE_TOKEN_INFO, idToken)
                .retrieve()
                .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> invalidToken())
                .onStatus(HttpStatusCode::is5xxServerError, (req, res) -> providerError())
                .body(GoogleTokenInfo.class));
    }

    private static <T> T call(Supplier<T> request) {
        try {
            T body = request.get();
            if (body == null) {
                throw new BusinessException(ErrorCode.SOCIAL_PROVIDER_ERROR);
            }
            return body;
        } catch (ResourceAccessException e) {
            // 연결 실패, 시간 초과
            throw new BusinessException(ErrorCode.SOCIAL_PROVIDER_ERROR);
        }
    }

    private static void invalidToken() {
        throw new BusinessException(ErrorCode.INVALID_SOCIAL_TOKEN);
    }

    private static void providerError() {
        throw new BusinessException(ErrorCode.SOCIAL_PROVIDER_ERROR);
    }

    public record KakaoTokenInfo(Long id, @JsonProperty("app_id") Long appId) {
    }

    public record NaverProfile(String resultcode, String message, Response response) {

        public record Response(String id) {
        }
    }

    /** exp는 초 단위 유닉스 시각 문자열로 온다 */
    public record GoogleTokenInfo(String aud, String iss, String sub, String exp) {
    }
}
