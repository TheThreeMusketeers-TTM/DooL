package com.dool.domain.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.auth.entity.PasswordResetCode;
import com.dool.domain.auth.mail.Mailer;
import com.dool.domain.auth.repository.PasswordResetCodeRepository;
import com.dool.domain.auth.service.PasswordResetService;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.error.BusinessException;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

/** 비밀번호 찾기 API (DL-111). 메일은 저장이 끝난 뒤 보내므로 @Transactional로 되돌리지 않고 직접 지운다 */
@SpringBootTest
class PasswordResetApiTest {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDateTime NOW = LocalDateTime.of(2027, 1, 4, 12, 0);
    private static final String EMAIL = "reset@dool.com";
    private static final String OLD_PASSWORD = "oldpass123";
    private static final String NEW_PASSWORD = "newpass456";

    @MockitoBean
    private Clock clock;

    @MockitoBean
    private Mailer mailer;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordResetCodeRepository resetCodeRepository;

    @Autowired
    private PasswordResetService passwordResetService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        given(mailer.isConfigured()).willReturn(true);
        timeIs(NOW);
        userRepository.save(User.ofEmail(EMAIL, passwordEncoder.encode(OLD_PASSWORD)));
    }

    @AfterEach
    void tearDown() {
        resetCodeRepository.deleteAll();
        userRepository.deleteAll();
    }

    // 전체 흐름

    @Test
    void 코드를_받아_새_비밀번호를_저장하면_새_비밀번호로만_로그인된다() throws Exception {
        String token = verifiedToken(EMAIL);

        reset(token, NEW_PASSWORD).andExpect(status().isNoContent()).andExpect(content().string(""));

        login(EMAIL, NEW_PASSWORD).andExpect(status().isOk());
        login(EMAIL, OLD_PASSWORD).andExpect(status().isUnauthorized());
    }

    @Test
    void 이메일은_공백과_대소문자를_정리해서_찾는다() throws Exception {
        String code = codeFor(" Reset@DooL.com ", EMAIL);

        verifyCode(" RESET@dool.com ", code).andExpect(status().isOk());
    }

    @Test
    void 코드와_토큰은_원래_값으로_저장하지_않는다() throws Exception {
        String code = codeFor(EMAIL, EMAIL);
        assertThat(saved(EMAIL).getCodeHash()).isNotEqualTo(code);

        String token = tokenOf(verifyCode(EMAIL, code));
        assertThat(saved(EMAIL).getCodeHash()).isNull();
        assertThat(saved(EMAIL).getTokenHash()).isNotEqualTo(token);
    }

    // 가입 여부가 드러나지 않는다

    @Test
    void 없는_이메일도_똑같이_204이고_메일은_보내지_않는다() throws Exception {
        sendCode("nobody@dool.com").andExpect(status().isNoContent()).andExpect(content().string(""));

        verify(mailer, after(300).never()).send(anyString(), anyString(), anyString());
    }

    @Test
    void 없는_이메일도_다시_보내기와_틀린_횟수_제한이_똑같다() throws Exception {
        String email = "nobody@dool.com";
        sendCode(email).andExpect(status().isNoContent());
        expectError(sendCode(email), 429, "RESET_CODE_SEND_LIMIT");

        useImpossibleCode(email);
        for (int i = 0; i < 4; i++) {
            expectError(verifyCode(email, "000000"), 400, "INVALID_RESET_CODE");
        }
        expectError(verifyCode(email, "000000"), 429, "RESET_CODE_LOCKED");
    }

    @Test
    void 소셜_계정이면_204이고_코드_대신_안내_메일을_보낸다() throws Exception {
        userRepository.save(User.ofSocial(Provider.KAKAO, "pwreset-kakao-1", "social@dool.com"));

        sendCode("social@dool.com").andExpect(status().isNoContent()).andExpect(content().string(""));

        verify(mailer, timeout(2000)).send(eq("social@dool.com"), anyString(), contains("카카오로 가입한 계정이에요"));
        verify(mailer, never()).send(anyString(), anyString(), contains("인증 코드:"));
    }

    // 코드 확인

    @Test
    void 코드를_받은_적이_없으면_400_INVALID_RESET_CODE() throws Exception {
        expectError(verifyCode(EMAIL, "123456"), 400, "INVALID_RESET_CODE");
    }

    @Test
    void 코드는_10분_직전까지_맞고_10분이_되면_400_RESET_CODE_EXPIRED() throws Exception {
        String code = codeFor(EMAIL, EMAIL);

        timeIs(NOW.plusMinutes(10));
        expectError(verifyCode(EMAIL, code), 400, "RESET_CODE_EXPIRED");
        timeIs(NOW.plusMinutes(10).minusSeconds(1));
        verifyCode(EMAIL, code).andExpect(status().isOk());
    }

    @Test
    void 다섯_번_틀리면_맞는_코드도_429이고_새_코드를_받으면_풀린다() throws Exception {
        String code = codeFor(EMAIL, EMAIL);
        for (int i = 0; i < 4; i++) {
            expectError(verifyCode(EMAIL, wrong(code)), 400, "INVALID_RESET_CODE");
        }
        expectError(verifyCode(EMAIL, wrong(code)), 429, "RESET_CODE_LOCKED");
        expectError(verifyCode(EMAIL, code), 429, "RESET_CODE_LOCKED");

        timeIs(NOW.plusMinutes(1));
        verifyCode(EMAIL, codeFor(EMAIL, EMAIL)).andExpect(status().isOk());
    }

    @Test
    void 동시에_틀려도_횟수가_빠지지_않는다() throws Exception {
        String wrong = wrong(codeFor(EMAIL, EMAIL));
        ExecutorService pool = Executors.newFixedThreadPool(5);
        try {
            List<Future<?>> tries = new ArrayList<>();
            for (int i = 0; i < 5; i++) {
                tries.add(pool.submit(() -> {
                    try {
                        passwordResetService.verifyCode(EMAIL, wrong);
                    } catch (BusinessException ignored) {
                        // 모두 틀린다. 횟수만 본다
                    }
                }));
            }
            for (Future<?> one : tries) {
                one.get();
            }
        } finally {
            pool.shutdown();
        }
        assertThat(saved(EMAIL).getFailedCount()).isEqualTo(5);
    }

    @Test
    void 맞는_코드도_한_번만_쓸_수_있다() throws Exception {
        String code = codeFor(EMAIL, EMAIL);
        verifyCode(EMAIL, code).andExpect(status().isOk());

        expectError(verifyCode(EMAIL, code), 400, "INVALID_RESET_CODE");
    }

    @Test
    void 숫자_6자리가_아니면_400_INVALID_INPUT이고_횟수에_넣지_않는다() throws Exception {
        codeFor(EMAIL, EMAIL);

        expectError(verifyCode(EMAIL, "12345"), 400, "INVALID_INPUT");
        expectError(verifyCode(EMAIL, "abcdef"), 400, "INVALID_INPUT");
        assertThat(saved(EMAIL).getFailedCount()).isZero();
    }

    // 다시 보내기

    @Test
    void 다시_보내기는_60초가_지나야_하고_전에_받은_토큰은_못_쓴다() throws Exception {
        String token = verifiedToken(EMAIL);

        timeIs(NOW.plusSeconds(59));
        expectError(sendCode(EMAIL), 429, "RESET_CODE_SEND_LIMIT");
        timeIs(NOW.plusSeconds(60));
        sendCode(EMAIL).andExpect(status().isNoContent());

        expectError(reset(token, NEW_PASSWORD), 400, "INVALID_RESET_TOKEN");
    }

    @Test
    void 다시_보내면_전에_받은_코드는_맞지_않는다() throws Exception {
        String first = codeFor(EMAIL, EMAIL);
        timeIs(NOW.plusMinutes(1));
        String second = codeFor(EMAIL, EMAIL);
        if (!first.equals(second)) {
            expectError(verifyCode(EMAIL, first), 400, "INVALID_RESET_CODE");
        }
        verifyCode(EMAIL, second).andExpect(status().isOk());
    }

    @Test
    void 하루_5번까지_보내고_다음_날_0시에_다시_보낼_수_있다() throws Exception {
        for (int i = 0; i < 5; i++) {
            timeIs(NOW.plusMinutes(i));
            sendCode(EMAIL).andExpect(status().isNoContent());
        }
        timeIs(NOW.toLocalDate().atTime(23, 59, 59));
        expectError(sendCode(EMAIL), 429, "RESET_CODE_SEND_LIMIT");
        timeIs(NOW.toLocalDate().plusDays(1).atStartOfDay());
        sendCode(EMAIL).andExpect(status().isNoContent());
    }

    // 새 비밀번호 저장

    @Test
    void 토큰은_한_번만_쓸_수_있다() throws Exception {
        String token = verifiedToken(EMAIL);
        reset(token, NEW_PASSWORD).andExpect(status().isNoContent());

        expectError(reset(token, "another789"), 400, "INVALID_RESET_TOKEN");
    }

    @Test
    void 토큰은_10분이_되면_못_쓴다() throws Exception {
        String token = verifiedToken(EMAIL);

        timeIs(NOW.plusMinutes(10));
        expectError(reset(token, NEW_PASSWORD), 400, "INVALID_RESET_TOKEN");
        login(EMAIL, OLD_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void 비밀번호_조건이_틀리면_400이고_같은_토큰으로_다시_보낼_수_있다() throws Exception {
        String token = verifiedToken(EMAIL);

        expectError(reset(token, "short1"), 400, "INVALID_PASSWORD_FORMAT");
        reset(token, NEW_PASSWORD).andExpect(status().isNoContent());
    }

    @Test
    void 없는_토큰이면_400_INVALID_RESET_TOKEN() throws Exception {
        expectError(reset("nothing", NEW_PASSWORD), 400, "INVALID_RESET_TOKEN");
    }

    // 메일

    @Test
    void 메일_설정이_없으면_가입_여부와_상관없이_503() throws Exception {
        given(mailer.isConfigured()).willReturn(false);

        expectError(sendCode(EMAIL), 503, "MAIL_NOT_CONFIGURED");
        expectError(sendCode("nobody@dool.com"), 503, "MAIL_NOT_CONFIGURED");
        assertThat(resetCodeRepository.count()).isZero();
    }

    @Test
    void 메일_보내기에_실패해도_응답은_204() throws Exception {
        willThrow(new MailSendException("fail")).given(mailer).send(anyString(), anyString(), anyString());

        sendCode(EMAIL).andExpect(status().isNoContent());
        verify(mailer, timeout(2000)).send(eq(EMAIL), anyString(), anyString());
    }

    // 지난 기록 지우기

    @Test
    void 하루가_지난_기록만_지운다() throws Exception {
        sendCode("old@dool.com").andExpect(status().isNoContent());
        timeIs(NOW.plusHours(23));
        sendCode(EMAIL).andExpect(status().isNoContent());

        timeIs(NOW.plusHours(25));
        passwordResetService.deleteOld();

        assertThat(resetCodeRepository.findAll()).extracting(PasswordResetCode::getEmail).containsExactly(EMAIL);
    }

    private void timeIs(LocalDateTime time) {
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(time.atZone(SEOUL).toInstant());
    }

    private PasswordResetCode saved(String email) {
        return resetCodeRepository.findAll().stream().filter(c -> c.getEmail().equals(email)).findFirst().orElseThrow();
    }

    /** 무작위 코드가 우연히 000000이어도 테스트가 흔들리지 않게 다른 코드로 바꿔 둔다 */
    private void useImpossibleCode(String email) {
        resetCodeRepository.deleteAll();
        resetCodeRepository.save(new PasswordResetCode(email, passwordEncoder.encode("999999"), NOW));
    }

    /** 코드를 보내고, 메일에 적힌 코드를 꺼낸다 */
    private String codeFor(String typedEmail, String to) throws Exception {
        clearInvocations(mailer);
        sendCode(typedEmail).andExpect(status().isNoContent());
        ArgumentCaptor<String> text = ArgumentCaptor.forClass(String.class);
        verify(mailer, timeout(2000)).send(eq(to), anyString(), text.capture());
        Matcher matcher = Pattern.compile("인증 코드: ([0-9]{6})").matcher(text.getValue());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private String verifiedToken(String email) throws Exception {
        return tokenOf(verifyCode(email, codeFor(email, email)));
    }

    private String tokenOf(ResultActions result) throws Exception {
        String body = result.andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return body.replaceAll(".*\"resetToken\":\"([^\"]+)\".*", "$1");
    }

    private static String wrong(String code) {
        return code.equals("000000") ? "000001" : "000000";
    }

    private ResultActions sendCode(String email) throws Exception {
        return postJson("/api/auth/password-reset/code", "{\"email\":\"" + email + "\"}");
    }

    private ResultActions verifyCode(String email, String code) throws Exception {
        return postJson("/api/auth/password-reset/verify", "{\"email\":\"" + email + "\",\"code\":\"" + code + "\"}");
    }

    private ResultActions reset(String token, String password) throws Exception {
        return postJson("/api/auth/password-reset",
                "{\"resetToken\":\"" + token + "\",\"newPassword\":\"" + password + "\"}");
    }

    private ResultActions login(String email, String password) throws Exception {
        return postJson("/api/auth/login", "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}");
    }

    private ResultActions postJson(String path, String body) throws Exception {
        return mockMvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static void expectError(ResultActions result, int status, String code) throws Exception {
        result.andExpect(status().is(status)).andExpect(jsonPath("$.code").value(code));
    }
}
