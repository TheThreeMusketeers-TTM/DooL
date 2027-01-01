package com.dool.domain.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.auth.social.SocialApiClient;
import com.dool.domain.auth.social.SocialApiClient.GoogleTokenInfo;
import com.dool.domain.auth.social.SocialApiClient.KakaoTokenInfo;
import com.dool.domain.auth.social.SocialApiClient.NaverProfile;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import com.jayway.jsonpath.JsonPath;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/**
 * 소셜 로그인 (DL-32). 회사 서버는 부르지 않고 SocialApiClient를 가짜로 바꾼다. 우리 앱인지 따지는 로직은 실제 코드가 돈다.
 * 테스트 설정: 카카오 앱 ID 123456, 구글 클라이언트 ID test-web-client / test-ios-client
 */
@SpringBootTest
@Transactional
class SocialAuthApiTest {

    /** 회원 번호가 다른 테스트와 겹치지 않게 큰 수에서 시작한다 ((provider, provider_id) 유니크) */
    private static final AtomicLong SEQ = new AtomicLong(9_100_000_000L);
    private static final long OUR_KAKAO_APP_ID = 123456L;
    private static final String OUR_GOOGLE_CLIENT = "test-web-client.apps.googleusercontent.com";
    private static final String GOOGLE_ISS = "https://accounts.google.com";

    @MockitoBean
    private SocialApiClient socialApiClient;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    // ---------- 카카오 ----------

    @Test
    void 카카오_처음_로그인하면_가입되고_약관_동의와_캐릭터_만들기가_필요하다() throws Exception {
        long kakaoId = SEQ.incrementAndGet();
        given(socialApiClient.kakaoTokenInfo("kakao-token")).willReturn(new KakaoTokenInfo(kakaoId, OUR_KAKAO_APP_ID));

        String body = login("kakao", "kakao-token")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isString())
                .andExpect(jsonPath("$.newUser").value(true))
                .andExpect(jsonPath("$.termsAgreed").value(false))
                .andExpect(jsonPath("$.hasCharacter").value(false))
                .andExpect(jsonPath("$.partnerLeft").value(false))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

        User user = userRepository.findByProviderAndProviderId(Provider.KAKAO, String.valueOf(kakaoId)).orElseThrow();
        assertThat(user.getEmail()).isNull();
        assertThat(user.getPassword()).isNull();
        assertThat(user.getTermsAgreedAt()).isNull();

        // 받은 우리 토큰으로 내 정보를 볼 수 있다
        mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer " + JsonPath.read(body, "$.accessToken")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(user.getId()))
                .andExpect(jsonPath("$.provider").value("KAKAO"))
                .andExpect(jsonPath("$.termsAgreed").value(false))
                .andExpect(jsonPath("$.hasCharacter").value(false));
    }

    @Test
    void 카카오_다시_로그인하면_같은_회원이고_새로_만들지_않는다() throws Exception {
        long kakaoId = SEQ.incrementAndGet();
        given(socialApiClient.kakaoTokenInfo(anyString())).willReturn(new KakaoTokenInfo(kakaoId, OUR_KAKAO_APP_ID));
        login("kakao", "first").andExpect(jsonPath("$.newUser").value(true));
        long count = userRepository.count();

        login("kakao", "second")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.newUser").value(false));

        assertThat(userRepository.count()).isEqualTo(count);
    }

    @Test
    void 다른_카카오_앱의_토큰이면_401_INVALID_SOCIAL_TOKEN() throws Exception {
        given(socialApiClient.kakaoTokenInfo(anyString()))
                .willReturn(new KakaoTokenInfo(SEQ.incrementAndGet(), 999999L));
        long count = userRepository.count();

        login("kakao", "other-app-token")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_SOCIAL_TOKEN"));

        assertThat(userRepository.count()).isEqualTo(count);
    }

    @Test
    void 잘못된_카카오_토큰이면_401() throws Exception {
        given(socialApiClient.kakaoTokenInfo(anyString()))
                .willThrow(new BusinessException(ErrorCode.INVALID_SOCIAL_TOKEN));

        login("kakao", "bad").andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_SOCIAL_TOKEN"));
    }

    @Test
    void 카카오가_app_id나_id를_안_주면_401() throws Exception {
        given(socialApiClient.kakaoTokenInfo("no-app")).willReturn(new KakaoTokenInfo(SEQ.incrementAndGet(), null));
        given(socialApiClient.kakaoTokenInfo("no-id")).willReturn(new KakaoTokenInfo(null, OUR_KAKAO_APP_ID));

        login("kakao", "no-app").andExpect(status().isUnauthorized());
        login("kakao", "no-id").andExpect(status().isUnauthorized());
    }

    // ---------- 네이버 ----------

    @Test
    void 네이버_처음_가입하고_다시_로그인한다() throws Exception {
        String naverId = "naver-" + SEQ.incrementAndGet();
        given(socialApiClient.naverProfile(anyString()))
                .willReturn(new NaverProfile("00", "success", new NaverProfile.Response(naverId)));

        login("naver", "naver-token").andExpect(status().isOk()).andExpect(jsonPath("$.newUser").value(true));
        login("naver", "naver-token").andExpect(status().isOk()).andExpect(jsonPath("$.newUser").value(false));

        assertThat(userRepository.findByProviderAndProviderId(Provider.NAVER, naverId)).isPresent();
    }

    @Test
    void 잘못된_네이버_토큰이면_401() throws Exception {
        given(socialApiClient.naverProfile("bad")).willThrow(new BusinessException(ErrorCode.INVALID_SOCIAL_TOKEN));
        given(socialApiClient.naverProfile("fail-code"))
                .willReturn(new NaverProfile("024", "Authentication failed", null));
        given(socialApiClient.naverProfile("no-id"))
                .willReturn(new NaverProfile("00", "success", new NaverProfile.Response(" ")));

        login("naver", "bad").andExpect(status().isUnauthorized());
        login("naver", "fail-code").andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_SOCIAL_TOKEN"));
        login("naver", "no-id").andExpect(status().isUnauthorized());
    }

    // ---------- 구글 ----------

    @Test
    void 구글_ID_token으로_처음_가입하고_다시_로그인한다() throws Exception {
        String sub = "google-" + SEQ.incrementAndGet();
        given(socialApiClient.googleTokenInfo(anyString())).willReturn(google(OUR_GOOGLE_CLIENT, GOOGLE_ISS, sub, 3600));

        login("google", idToken("a")).andExpect(status().isOk()).andExpect(jsonPath("$.newUser").value(true));
        login("google", idToken("a")).andExpect(status().isOk()).andExpect(jsonPath("$.newUser").value(false));

        assertThat(userRepository.findByProviderAndProviderId(Provider.GOOGLE, sub)).isPresent();
    }

    @Test
    void 구글_클라이언트_ID를_여러_개_넣으면_어느_것이든_통과한다() throws Exception {
        given(socialApiClient.googleTokenInfo(anyString())).willReturn(
                google("test-ios-client.apps.googleusercontent.com", "accounts.google.com",
                        "google-" + SEQ.incrementAndGet(), 3600));

        login("google", idToken("ios")).andExpect(status().isOk());
    }

    @Test
    void 다른_구글_앱의_토큰이면_401_INVALID_SOCIAL_TOKEN() throws Exception {
        given(socialApiClient.googleTokenInfo(anyString())).willReturn(
                google("someone-else.apps.googleusercontent.com", GOOGLE_ISS, "google-" + SEQ.incrementAndGet(), 3600));

        login("google", idToken("other")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_SOCIAL_TOKEN"));
    }

    @Test
    void 구글_발급자가_다르거나_만료됐거나_sub이_없으면_401() throws Exception {
        String sub = "google-" + SEQ.incrementAndGet();
        given(socialApiClient.googleTokenInfo(idToken("bad-iss")))
                .willReturn(google(OUR_GOOGLE_CLIENT, "https://evil.com", sub, 3600));
        given(socialApiClient.googleTokenInfo(idToken("expired")))
                .willReturn(google(OUR_GOOGLE_CLIENT, GOOGLE_ISS, sub, -10));
        given(socialApiClient.googleTokenInfo(idToken("no-sub")))
                .willReturn(google(OUR_GOOGLE_CLIENT, GOOGLE_ISS, null, 3600));
        given(socialApiClient.googleTokenInfo(idToken("bad")))
                .willThrow(new BusinessException(ErrorCode.INVALID_SOCIAL_TOKEN));

        for (String token : List.of("bad-iss", "expired", "no-sub", "bad")) {
            login("google", idToken(token)).andExpect(status().isUnauthorized());
        }
        assertThat(userRepository.findByProviderAndProviderId(Provider.GOOGLE, sub)).isEmpty();
    }

    @Test
    void 구글_ID_token_모양이_아니면_구글을_부르지_않고_401() throws Exception {
        for (String token : List.of("plain-access-token", "fake.id.token", "a.b", "e30.e30.")) {
            login("google", token).andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("INVALID_SOCIAL_TOKEN"));
        }
        verify(socialApiClient, never()).googleTokenInfo(anyString());
    }

    // ---------- 공통 ----------

    @Test
    void 회사가_다르면_회원_번호가_같아도_다른_회원이다() throws Exception {
        long sameId = SEQ.incrementAndGet();
        given(socialApiClient.kakaoTokenInfo(anyString())).willReturn(new KakaoTokenInfo(sameId, OUR_KAKAO_APP_ID));
        given(socialApiClient.naverProfile(anyString()))
                .willReturn(new NaverProfile("00", "success", new NaverProfile.Response(String.valueOf(sameId))));

        login("kakao", "t").andExpect(jsonPath("$.newUser").value(true));
        login("naver", "t").andExpect(jsonPath("$.newUser").value(true));
    }

    @Test
    void 회사_서버에_연결하지_못하면_502_SOCIAL_PROVIDER_ERROR() throws Exception {
        given(socialApiClient.kakaoTokenInfo(anyString()))
                .willThrow(new BusinessException(ErrorCode.SOCIAL_PROVIDER_ERROR));

        login("kakao", "t").andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.code").value("SOCIAL_PROVIDER_ERROR"));
    }

    @Test
    void 없는_로그인_방법이나_빈_토큰은_400_INVALID_INPUT() throws Exception {
        login("apple", "t").andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        login("email", "t").andExpect(status().isBadRequest());
        login("kakao", " ").andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 이미_가입된_소셜_회원은_캐릭터와_약관_상태를_그대로_알려준다() throws Exception {
        long kakaoId = SEQ.incrementAndGet();
        User user = User.ofSocial(Provider.KAKAO, String.valueOf(kakaoId), null);
        user.agreeTermsAfterSignup(false, LocalDateTime.now());
        user.updateCharacter("민지", Gender.FEMALE);
        userRepository.save(user);
        given(socialApiClient.kakaoTokenInfo(anyString())).willReturn(new KakaoTokenInfo(kakaoId, OUR_KAKAO_APP_ID));

        login("kakao", "t")
                .andExpect(jsonPath("$.newUser").value(false))
                .andExpect(jsonPath("$.termsAgreed").value(true))
                .andExpect(jsonPath("$.hasCharacter").value(true));
    }

    @Test
    void 짝꿍이_탈퇴한_회원이_다시_로그인하면_partnerLeft가_true이다() throws Exception {
        long kakaoId = SEQ.incrementAndGet();
        User user = User.ofSocial(Provider.KAKAO, String.valueOf(kakaoId), null);
        user.changePartnerLeft(true);
        userRepository.save(user);
        given(socialApiClient.kakaoTokenInfo(anyString())).willReturn(new KakaoTokenInfo(kakaoId, OUR_KAKAO_APP_ID));

        login("kakao", "t")
                .andExpect(jsonPath("$.newUser").value(false))
                .andExpect(jsonPath("$.partnerLeft").value(true));
    }

    private ResultActions login(String provider, String token) throws Exception {
        return mockMvc.perform(post("/api/auth/social/" + provider)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + token + "\"}"));
    }

    /** 구글 ID token 모양(헤더.본문.서명)의 가짜 토큰. 서명 자리에 이름을 넣어 서로 다르게 만든다 */
    private static String idToken(String name) {
        Base64.Encoder encoder = Base64.getUrlEncoder().withoutPadding();
        return encoder.encodeToString("{\"alg\":\"RS256\"}".getBytes(StandardCharsets.UTF_8))
                + "." + encoder.encodeToString("{\"sub\":\"1\"}".getBytes(StandardCharsets.UTF_8))
                + "." + encoder.encodeToString(name.getBytes(StandardCharsets.UTF_8));
    }

    private static GoogleTokenInfo google(String aud, String iss, String sub, long expiresInSeconds) {
        String exp = String.valueOf(Instant.now().plusSeconds(expiresInSeconds).getEpochSecond());
        return new GoogleTokenInfo(aud, iss, sub, exp);
    }
}
