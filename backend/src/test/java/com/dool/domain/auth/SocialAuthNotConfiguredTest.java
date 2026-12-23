package com.dool.domain.auth;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.auth.social.SocialApiClient;
import com.dool.domain.auth.social.SocialApiClient.NaverProfile;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 카카오 앱 ID·구글 클라이언트 ID가 비어 있을 때 (DL-32). 확인을 건너뛰지 않고 막는다 */
@SpringBootTest
@Transactional
@TestPropertySource(properties = {"social.kakao-app-id=", "social.google-client-ids="})
class SocialAuthNotConfiguredTest {

    @MockitoBean
    private SocialApiClient socialApiClient;

    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @Test
    void 카카오_앱_ID가_비어_있으면_503이고_카카오_서버를_부르지_않는다() throws Exception {
        login("kakao").andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("SOCIAL_LOGIN_NOT_CONFIGURED"));
        verify(socialApiClient, never()).kakaoTokenInfo(anyString());
    }

    @Test
    void 구글_클라이언트_ID가_비어_있으면_503() throws Exception {
        login("google").andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("SOCIAL_LOGIN_NOT_CONFIGURED"));
        verify(socialApiClient, never()).googleTokenInfo(anyString());
    }

    @Test
    void 네이버는_ID_설정과_상관없이_동작한다() throws Exception {
        given(socialApiClient.naverProfile(anyString()))
                .willReturn(new NaverProfile("00", "success", new NaverProfile.Response("naver-not-configured-1")));

        login("naver").andExpect(status().isOk());
    }

    private ResultActions login(String provider) throws Exception {
        return mockMvc.perform(post("/api/auth/social/" + provider)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"t\"}"));
    }
}
