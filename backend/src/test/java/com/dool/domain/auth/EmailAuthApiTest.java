package com.dool.domain.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.auth.entity.AgreementType;
import com.dool.domain.auth.entity.UserAgreement;
import com.dool.domain.auth.repository.UserAgreementRepository;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.util.Map;
import java.util.stream.Collectors;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
class EmailAuthApiTest {

    private static final String AGREE_ALL = "{\"terms\":true,\"privacy\":true,\"marketing\":true}";
    private static final String AGREE_REQUIRED = "{\"terms\":true,\"privacy\":true,\"marketing\":false}";

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserAgreementRepository userAgreementRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @AfterEach
    void tearDown() {
        userAgreementRepository.deleteAll();
        userRepository.deleteAll();
    }

    private String signupBody(String email, String password, String agreements) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\",\"agreements\":" + agreements + "}";
    }

    private String loginBody(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    private void saveEmailUser(String email, String rawPassword) {
        userRepository.save(User.ofEmail(email, passwordEncoder.encode(rawPassword)));
    }

    // 이메일 중복 확인

    @Test
    void 가입되지_않은_이메일이면_사용할_수_있다() throws Exception {
        mockMvc.perform(get("/api/auth/email/check").param("email", "new@dool.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(true));
    }

    @Test
    void 이미_가입된_이메일이면_사용할_수_없다_대소문자는_구분하지_않는다() throws Exception {
        saveEmailUser("taken@dool.com", "abcd1234");

        mockMvc.perform(get("/api/auth/email/check").param("email", " Taken@Dool.com "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false));
    }

    @Test
    void 소셜_가입에_쓰인_이메일도_사용할_수_없다() throws Exception {
        userRepository.save(User.ofSocial(Provider.KAKAO, "emailauth-kakao-1", "social@dool.com"));

        mockMvc.perform(get("/api/auth/email/check").param("email", "social@dool.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false));
    }

    @Test
    void 이메일_형식이_아니면_400_INVALID_INPUT() throws Exception {
        mockMvc.perform(get("/api/auth/email/check").param("email", "not-an-email"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 이메일을_보내지_않으면_400_INVALID_INPUT() throws Exception {
        mockMvc.perform(get("/api/auth/email/check"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    // 가입

    @Test
    void 가입하면_토큰을_주고_비밀번호는_암호화해서_저장한다() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody("Hello@Dool.com", "abcd1234", AGREE_REQUIRED)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();

        User user = userRepository.findByEmail("hello@dool.com").orElseThrow();
        assertThat(user.getProvider()).isEqualTo(Provider.EMAIL);
        assertThat(user.getPassword()).isNotEqualTo("abcd1234");
        assertThat(passwordEncoder.matches("abcd1234", user.getPassword())).isTrue();

        String token = com.jayway.jsonpath.JsonPath.read(result.getResponse().getContentAsString(), "$.accessToken");
        assertThat(jwtProvider.getUserId(token)).isEqualTo(user.getId());
    }

    @Test
    void 가입하면_약관_동의를_저장한다_선택_약관을_안_고르면_false() throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody("terms@dool.com", "abcd1234", AGREE_REQUIRED)))
                .andExpect(status().isCreated());

        User user = userRepository.findByEmail("terms@dool.com").orElseThrow();
        Map<AgreementType, Boolean> agreements = userAgreementRepository.findByUserId(user.getId()).stream()
                .collect(Collectors.toMap(UserAgreement::getType, UserAgreement::isAgreed));
        assertThat(agreements).containsExactlyInAnyOrderEntriesOf(Map.of(
                AgreementType.TERMS, true,
                AgreementType.PRIVACY, true,
                AgreementType.MARKETING, false));
    }

    @Test
    void 마케팅에_동의하면_true로_저장한다() throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody("marketing@dool.com", "abcd1234", AGREE_ALL)))
                .andExpect(status().isCreated());

        User user = userRepository.findByEmail("marketing@dool.com").orElseThrow();
        assertThat(userAgreementRepository.findByUserId(user.getId()))
                .filteredOn(a -> a.getType() == AgreementType.MARKETING)
                .singleElement()
                .extracting(UserAgreement::isAgreed)
                .isEqualTo(true);
    }

    @Test
    void 중복_이메일로_가입하면_409_EMAIL_ALREADY_EXISTS() throws Exception {
        saveEmailUser("dup@dool.com", "abcd1234");

        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody("DUP@dool.com", "efgh5678", AGREE_REQUIRED)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_EXISTS"));
    }

    @Test
    void 비밀번호가_8자보다_짧으면_400_INVALID_PASSWORD_FORMAT() throws Exception {
        assertWeakPassword("abc123");
    }

    @Test
    void 비밀번호에_숫자가_없으면_400_INVALID_PASSWORD_FORMAT() throws Exception {
        assertWeakPassword("abcdefgh");
    }

    @Test
    void 비밀번호에_영문이_없으면_400_INVALID_PASSWORD_FORMAT() throws Exception {
        assertWeakPassword("12345678");
    }

    @Test
    void 비밀번호에_공백이_있으면_400_INVALID_PASSWORD_FORMAT() throws Exception {
        assertWeakPassword("abcd 1234");
    }

    private void assertWeakPassword(String password) throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody("weak@dool.com", password, AGREE_REQUIRED)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PASSWORD_FORMAT"));
        assertThat(userRepository.existsByEmail("weak@dool.com")).isFalse();
    }

    @Test
    void 필수_약관에_동의하지_않으면_400_REQUIRED_TERMS_NOT_AGREED() throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody("noterms@dool.com", "abcd1234",
                                "{\"terms\":true,\"privacy\":false,\"marketing\":true}")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("REQUIRED_TERMS_NOT_AGREED"));
        assertThat(userRepository.existsByEmail("noterms@dool.com")).isFalse();
    }

    @Test
    void 약관_칸을_보내지_않으면_400_INVALID_INPUT() throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"a@dool.com\",\"password\":\"abcd1234\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    // 로그인

    @Test
    void 이메일과_비밀번호가_맞으면_토큰을_준다() throws Exception {
        saveEmailUser("login@dool.com", "abcd1234");
        Long userId = userRepository.findByEmail("login@dool.com").orElseThrow().getId();

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(" Login@Dool.com", "abcd1234")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();

        String token = com.jayway.jsonpath.JsonPath.read(result.getResponse().getContentAsString(), "$.accessToken");
        assertThat(jwtProvider.getUserId(token)).isEqualTo(userId);
    }

    @Test
    void 비밀번호가_틀리면_401_LOGIN_FAILED() throws Exception {
        saveEmailUser("wrong@dool.com", "abcd1234");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody("wrong@dool.com", "abcd12345")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("LOGIN_FAILED"));
    }

    @Test
    void 없는_이메일이면_같은_401_LOGIN_FAILED() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody("nobody@dool.com", "abcd1234")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("LOGIN_FAILED"));
    }

    @Test
    void 소셜_가입_회원은_이메일로_로그인할_수_없다() throws Exception {
        userRepository.save(User.ofSocial(Provider.KAKAO, "emailauth-kakao-2", "kakao@dool.com"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody("kakao@dool.com", "abcd1234")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("LOGIN_FAILED"));
    }

    @Test
    void 가입한_뒤_같은_비밀번호로_로그인할_수_있다() throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody("flow@dool.com", "abcd1234", AGREE_REQUIRED)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody("flow@dool.com", "abcd1234")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());
    }

    @Test
    void 공백과_대문자가_섞인_이메일로_가입하면_정리해서_저장하고_그_값으로_로그인된다() throws Exception {
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody(" New@Dool.com ", "abcd1234", AGREE_REQUIRED)))
                .andExpect(status().isCreated());

        User user = userRepository.findByEmail("new@dool.com").orElseThrow();
        assertThat(user.getEmail()).isEqualTo("new@dool.com");

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody("new@dool.com", "abcd1234")))
                .andExpect(status().isOk())
                .andReturn();

        String token = com.jayway.jsonpath.JsonPath.read(result.getResponse().getContentAsString(), "$.accessToken");
        assertThat(jwtProvider.getUserId(token)).isEqualTo(user.getId());
    }
}
