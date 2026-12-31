package com.dool.domain.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.concurrent.atomic.AtomicInteger;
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

/** 가입 뒤 약관 동의 POST /api/users/me/agreements 와 /api/users/me 의 termsAgreed (DL-32) */
@SpringBootTest
@Transactional
class UserAgreementApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDateTime T1 = LocalDateTime.of(2026, 12, 23, 10, 0);
    private static final LocalDateTime T2 = LocalDateTime.of(2026, 12, 24, 9, 30);

    @MockitoBean
    private Clock clock;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User socialUser;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        setNow(T1);
        socialUser = userRepository.save(User.ofSocial(Provider.KAKAO, "agreement-test-" + SEQ.incrementAndGet(), null));
    }

    @Test
    void 소셜_첫_가입자는_termsAgreed가_false다() throws Exception {
        me(socialUser).andExpect(status().isOk()).andExpect(jsonPath("$.termsAgreed").value(false));
    }

    @Test
    void 필수_2개에_동의하면_저장되고_termsAgreed가_true가_된다() throws Exception {
        agree(socialUser, true, true, false)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(socialUser.getId()))
                .andExpect(jsonPath("$.termsAgreed").value(true))
                .andExpect(jsonPath("$.hasCharacter").value(false));

        User saved = userRepository.findById(socialUser.getId()).orElseThrow();
        assertThat(saved.getTermsAgreedAt()).isEqualTo(T1);
        assertThat(saved.getPrivacyAgreedAt()).isEqualTo(T1);
        assertThat(saved.getMarketingAgreedAt()).isNull();
        me(socialUser).andExpect(jsonPath("$.termsAgreed").value(true));
    }

    @Test
    void 약관_동의_응답에도_사귄_날이_들어간다() throws Exception {
        agree(socialUser, true, true, false)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate", nullValue()));

        socialUser.changeStartDate(LocalDate.of(2025, 3, 1));
        userRepository.saveAndFlush(socialUser);

        agree(socialUser, true, true, false)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate").value("2025-03-01"));
    }

    @Test
    void 마케팅에_동의하면_시각을_남긴다() throws Exception {
        agree(socialUser, true, true, true).andExpect(status().isOk());

        assertThat(userRepository.findById(socialUser.getId()).orElseThrow().getMarketingAgreedAt()).isEqualTo(T1);
    }

    @Test
    void 필수_약관을_하나라도_빼면_400_REQUIRED_TERMS_NOT_AGREED() throws Exception {
        agree(socialUser, true, false, true)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("REQUIRED_TERMS_NOT_AGREED"));
        agree(socialUser, false, true, false).andExpect(status().isBadRequest());
        postAgreement(socialUser, "{\"marketing\":true}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("REQUIRED_TERMS_NOT_AGREED"));

        assertThat(userRepository.findById(socialUser.getId()).orElseThrow().getTermsAgreedAt()).isNull();
    }

    @Test
    void 이미_동의한_사람이_다시_보내면_필수_동의_시각은_그대로이고_마케팅만_바뀐다() throws Exception {
        agree(socialUser, true, true, true).andExpect(status().isOk());
        setNow(T2);

        agree(socialUser, true, true, false).andExpect(status().isOk()).andExpect(jsonPath("$.termsAgreed").value(true));
        User afterOff = userRepository.findById(socialUser.getId()).orElseThrow();
        assertThat(afterOff.getTermsAgreedAt()).isEqualTo(T1);
        assertThat(afterOff.getPrivacyAgreedAt()).isEqualTo(T1);
        assertThat(afterOff.getMarketingAgreedAt()).isNull();

        agree(socialUser, true, true, true).andExpect(status().isOk());
        assertThat(userRepository.findById(socialUser.getId()).orElseThrow().getMarketingAgreedAt()).isEqualTo(T2);
    }

    @Test
    void 마케팅에_이미_동의했으면_다시_동의해도_처음_시각을_둔다() throws Exception {
        agree(socialUser, true, true, true).andExpect(status().isOk());
        setNow(T2);

        agree(socialUser, true, true, true).andExpect(status().isOk());

        assertThat(userRepository.findById(socialUser.getId()).orElseThrow().getMarketingAgreedAt()).isEqualTo(T1);
    }

    @Test
    void 이메일_가입자는_termsAgreed가_true로_나온다() throws Exception {
        String email = "agreement-" + SEQ.incrementAndGet() + "@test.dev";
        String body = "{\"email\":\"" + email + "\",\"password\":\"abcd1234\","
                + "\"agreements\":{\"terms\":true,\"privacy\":true,\"marketing\":false}}";
        mockMvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
        User emailUser = userRepository.findByEmail(email).orElseThrow();

        me(emailUser).andExpect(jsonPath("$.provider").value("EMAIL")).andExpect(jsonPath("$.termsAgreed").value(true));
    }

    @Test
    void 본문이_없으면_400_토큰이_없으면_401() throws Exception {
        mockMvc.perform(post("/api/users/me/agreements")
                        .header("Authorization", bearer(socialUser))
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/users/me/agreements")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"terms\":true,\"privacy\":true}"))
                .andExpect(status().isUnauthorized());
    }

    private void setNow(LocalDateTime seoulTime) {
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(seoulTime.atZone(SEOUL).toInstant());
    }

    private ResultActions agree(User user, boolean terms, boolean privacy, boolean marketing) throws Exception {
        return postAgreement(user, "{\"terms\":" + terms + ",\"privacy\":" + privacy + ",\"marketing\":" + marketing + "}");
    }

    private ResultActions postAgreement(User user, String body) throws Exception {
        return mockMvc.perform(post("/api/users/me/agreements")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private ResultActions me(User user) throws Exception {
        return mockMvc.perform(get("/api/users/me").header("Authorization", bearer(user)));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
