package com.dool.domain.letter;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 편지 API (DL-74) */
@SpringBootTest
@Transactional
class LetterApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 17);

    @MockitoBean
    private Clock clock;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User minji;
    private User junho;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        setNow(TODAY.atTime(9, 0));
        minji = newUser();
        junho = newUser();
        coupleRepository.save(Couple.connect(minji, junho, TODAY.atTime(8, 0)));
    }

    @Test
    void 바로_보낸_편지는_상대의_새_편지가_되고_읽으면_읽은_편지로_간다() throws Exception {
        long id = idOf(write(minji, "  안녕  ", null, null));

        mailbox(junho).andExpect(jsonPath("$.unread[*].content", contains("안녕")))
                .andExpect(jsonPath("$.unread[0].title").value("제목"))
                .andExpect(jsonPath("$.unread[0].paper").value(nullValue()));
        mailbox(minji).andExpect(jsonPath("$.unread", hasSize(0)));
        home(junho).andExpect(jsonPath("$.newLetters").value(1));

        read(junho, id).andExpect(jsonPath("$.content").value("안녕"))
                .andExpect(jsonPath("$.readAt").exists());

        mailbox(junho).andExpect(jsonPath("$.unread", hasSize(0)))
                .andExpect(jsonPath("$.read", hasSize(1)));
        home(junho).andExpect(jsonPath("$.newLetters").value(0));
    }

    @Test
    void 날짜를_정한_편지는_도착_전에는_내용이_없고_남은_날만_보인다() throws Exception {
        write(minji, "새해 복 많이", null, TODAY.plusDays(15));
        long soon = idOf(write(minji, "메리 크리스마스", "letter-basic", TODAY.plusDays(8)));

        mailbox(junho).andExpect(jsonPath("$.coming[*].daysLeft", contains(8, 15)))
                .andExpect(jsonPath("$.coming[0].content").doesNotExist())
                .andExpect(jsonPath("$.unread", hasSize(0)));
        home(junho).andExpect(jsonPath("$.newLetters").value(0));
        read(junho, soon).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("LETTER_NOT_FOUND"));

        setNow(TODAY.plusDays(8).atStartOfDay());

        mailbox(junho).andExpect(jsonPath("$.unread[*].content", contains("메리 크리스마스")))
                .andExpect(jsonPath("$.unread[0].paper").value("letter-basic"))
                .andExpect(jsonPath("$.coming", hasSize(1)));
    }

    @Test
    void 내게_온_편지가_아니면_읽을_수_없다() throws Exception {
        long id = idOf(write(minji, "안녕", null, null));

        read(minji, id).andExpect(status().isNotFound());
    }

    @Test
    void 제목이_없거나_너무_길면_보낼_수_없다() throws Exception {
        write(minji, "  ", "안녕", null, null).andExpect(status().isBadRequest());
        write(minji, "가".repeat(31), "안녕", null, null).andExpect(status().isBadRequest());
    }

    @Test
    void 빈_편지와_오늘_이전_날짜는_보낼_수_없다() throws Exception {
        write(minji, "   ", null, null).andExpect(status().isBadRequest());
        write(minji, "가".repeat(1001), null, null).andExpect(status().isBadRequest());
        write(minji, "안녕", null, TODAY).andExpect(status().isBadRequest());
    }

    @Test
    void 사지_않은_편지지는_쓸_수_없다() throws Exception {
        write(minji, "안녕", "letter-heart", null).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ITEM_NOT_AVAILABLE"));
        write(minji, "안녕", "hair-bob", null).andExpect(status().isNotFound());
    }

    private ResultActions write(User user, String content, String paper, LocalDate deliverOn) throws Exception {
        return write(user, "제목", content, paper, deliverOn);
    }

    private ResultActions write(User user, String title, String content, String paper, LocalDate deliverOn)
            throws Exception {
        String body = "{\"title\":\"" + title + "\",\"content\":\"" + content + "\""
                + (paper == null ? "" : ",\"paper\":\"" + paper + "\"")
                + (deliverOn == null ? "" : ",\"deliverOn\":\"" + deliverOn + "\"") + "}";
        return send(user, post("/api/letters").contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions mailbox(User user) throws Exception {
        return send(user, get("/api/letters")).andExpect(status().isOk());
    }

    private ResultActions read(User user, long id) throws Exception {
        return send(user, post("/api/letters/" + id + "/read"));
    }

    private ResultActions home(User user) throws Exception {
        return send(user, get("/api/home")).andExpect(status().isOk());
    }

    private ResultActions send(User user, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + jwtProvider.createAccessToken(user.getId())));
    }

    private static long idOf(ResultActions result) throws Exception {
        String body = result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) com.jayway.jsonpath.JsonPath.read(body, "$.id")).longValue();
    }

    private void setNow(LocalDateTime now) {
        when(clock.instant()).thenReturn(now.atZone(SEOUL).toInstant());
        when(clock.getZone()).thenReturn(SEOUL);
    }

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "letter-" + SEQ.incrementAndGet(), null));
    }
}
