package com.dool.domain.mypage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.time.LocalDateTime;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 마이페이지 이메일 회원 비밀번호 변경 API 테스트 (DL-120) */
@SpringBootTest
@Transactional
class MypagePasswordApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger(1);

    @Autowired private WebApplicationContext context;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User emailUser;
    private User socialUser;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        int n = SEQ.getAndIncrement();

        User u1 = User.ofEmail("mypage_pw_" + n + "@dool.app", passwordEncoder.encode("oldpass123"));
        u1.agreeTerms(false, LocalDateTime.of(2026, 12, 1, 10, 0));
        emailUser = userRepository.save(u1);

        User u2 = User.ofSocial(Provider.KAKAO, "kakao-pw-" + n, "kakao_pw_" + n + "@dool.app");
        u2.agreeTerms(false, LocalDateTime.of(2026, 12, 1, 10, 0));
        socialUser = userRepository.save(u2);
    }

    @Test
    void 현재_비밀번호_확인_성공_시_204를_반환한다() throws Exception {
        mockMvc.perform(post("/api/mypage/password/verify")
                        .header("Authorization", bearer(emailUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "oldpass123"
                                }
                                """))
                .andExpect(status().isNoContent());
    }

    @Test
    void 현재_비밀번호_확인_실패_시_400_INVALID_CURRENT_PASSWORD를_반환한다() throws Exception {
        mockMvc.perform(post("/api/mypage/password/verify")
                        .header("Authorization", bearer(emailUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "wrongpass1"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_CURRENT_PASSWORD"));
    }

    @Test
    void 소셜_로그인_회원은_현재_비밀번호_확인에서도_400을_반환한다() throws Exception {
        mockMvc.perform(post("/api/mypage/password/verify")
                        .header("Authorization", bearer(socialUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "oldpass123"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PASSWORD_CHANGE_NOT_SUPPORTED"));
    }

    @Test
    void 이메일_회원_비밀번호_변경_성공_후_새_비밀번호로_로그인할_수_있다() throws Exception {
        mockMvc.perform(patch("/api/mypage/password")
                        .header("Authorization", bearer(emailUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "oldpass123",
                                  "newPassword": "newpass456"
                                }
                                """))
                .andExpect(status().isNoContent());

        User reloaded = userRepository.findById(emailUser.getId()).orElseThrow();
        assertThat(passwordEncoder.matches("newpass456", reloaded.getPassword())).isTrue();
        assertThat(passwordEncoder.matches("oldpass123", reloaded.getPassword())).isFalse();

        // 실제 이메일 로그인 API로 새 비밀번호 로그인 검증
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "newpass456"
                                }
                                """.formatted(emailUser.getEmail())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());
    }

    @Test
    void 현재_비밀번호가_틀리면_400_INVALID_CURRENT_PASSWORD를_반환한다() throws Exception {
        mockMvc.perform(patch("/api/mypage/password")
                        .header("Authorization", bearer(emailUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "wrongpass1",
                                  "newPassword": "newpass456"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_CURRENT_PASSWORD"));
    }

    @Test
    void 새_비밀번호가_규칙에_맞지_않으면_400_INVALID_PASSWORD_FORMAT을_반환한다() throws Exception {
        mockMvc.perform(patch("/api/mypage/password")
                        .header("Authorization", bearer(emailUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "oldpass123",
                                  "newPassword": "onlyletters"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PASSWORD_FORMAT"));
    }

    @Test
    void 새_비밀번호가_현재_비밀번호와_같으면_400_SAME_AS_CURRENT_PASSWORD를_반환한다() throws Exception {
        mockMvc.perform(patch("/api/mypage/password")
                        .header("Authorization", bearer(emailUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "oldpass123",
                                  "newPassword": "oldpass123"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("SAME_AS_CURRENT_PASSWORD"));
    }

    @Test
    void 소셜_로그인_회원은_400_PASSWORD_CHANGE_NOT_SUPPORTED를_반환한다() throws Exception {
        mockMvc.perform(patch("/api/mypage/password")
                        .header("Authorization", bearer(socialUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "oldpass123",
                                  "newPassword": "newpass456"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PASSWORD_CHANGE_NOT_SUPPORTED"));
    }

    @Test
    void 필수_필드가_비어_있으면_400_INVALID_INPUT을_반환한다() throws Exception {
        mockMvc.perform(patch("/api/mypage/password")
                        .header("Authorization", bearer(emailUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "",
                                  "newPassword": "newpass456"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 인증_토큰이_없으면_401을_반환한다() throws Exception {
        mockMvc.perform(patch("/api/mypage/password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "oldpass123",
                                  "newPassword": "newpass456"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
