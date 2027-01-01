package com.dool.domain.user;

import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
class UserMeApiTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @AfterEach
    void tearDown() {
        userRepository.deleteAll();
    }

    @Test
    void 토큰이_있으면_내_정보를_준다() throws Exception {
        User user = userRepository.save(User.ofSocial(Provider.KAKAO, "kakao-1", null));
        String token = jwtProvider.createAccessToken(user.getId());

        mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(user.getId()))
                .andExpect(jsonPath("$.provider").value("KAKAO"))
                .andExpect(jsonPath("$.hasCharacter").value(false))
                .andExpect(jsonPath("$.connected").value(false));
    }

    @Test
    void 사귄_날은_저장_전에는_null이고_저장하면_날짜_비우면_다시_null이다() throws Exception {
        User user = userRepository.save(User.ofSocial(Provider.KAKAO, "kakao-start-date", null));
        String token = jwtProvider.createAccessToken(user.getId());

        me(token).andExpect(status().isOk()).andExpect(jsonPath("$.startDate", nullValue()));

        saveStartDate(token, "\"2025-03-01\"");
        me(token).andExpect(status().isOk()).andExpect(jsonPath("$.startDate").value("2025-03-01"));

        saveStartDate(token, "null");
        me(token).andExpect(status().isOk()).andExpect(jsonPath("$.startDate", nullValue()));
    }

    @Test
    void 가입_직후_partnerLeft는_false이고_짝꿍이_탈퇴하면_true이다() throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"partner-left@dool.app","password":"abcd1234!",
                                 "agreements":{"terms":true,"privacy":true,"marketing":false}}"""))
                .andExpect(status().is2xxSuccessful());
        User user = userRepository.findByEmail("partner-left@dool.app").orElseThrow();
        String token = jwtProvider.createAccessToken(user.getId());
        me(token).andExpect(status().isOk()).andExpect(jsonPath("$.partnerLeft").value(false));

        user.changePartnerLeft(true);
        userRepository.save(user);

        me(token).andExpect(status().isOk()).andExpect(jsonPath("$.partnerLeft").value(true));
    }

    @Test
    void 토큰이_없으면_401_UNAUTHORIZED() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void 잘못된_토큰이면_401_INVALID_TOKEN() throws Exception {
        mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer not-a-token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_TOKEN"));
    }

    @Test
    void 없는_회원이면_404_USER_NOT_FOUND() throws Exception {
        String token = jwtProvider.createAccessToken(999_999L);

        mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("USER_NOT_FOUND"));
    }

    @Test
    void 서버_상태_확인은_토큰_없이_열린다() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk());
    }

    private ResultActions me(String token) throws Exception {
        return mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer " + token));
    }

    /** dateJson은 "\"2025-03-01\"" 또는 "null" */
    private void saveStartDate(String token, String dateJson) throws Exception {
        mockMvc.perform(put("/api/couples/start-date")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"startDate\":" + dateJson + "}"))
                .andExpect(status().isOk());
    }
}
