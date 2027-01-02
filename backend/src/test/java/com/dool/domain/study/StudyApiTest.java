package com.dool.domain.study;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.study.repository.StudySessionRepository;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 공부 타이머·주간 현황 API (DL-70) */
@SpringBootTest
@Transactional
class StudyApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDate MONDAY = LocalDate.of(2026, 12, 21);

    @MockitoBean
    private Clock clock;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private StudySessionRepository studySessionRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User minji;
    private User junho;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        setNow(MONDAY.atTime(9, 0));
        minji = newUser();
        junho = newUser();
        coupleRepository.save(Couple.connect(minji, junho, MONDAY.atTime(8, 0)));
    }

    @Test
    void 처음에는_둘_다_공부하지_않고_시간이_0이다() throws Exception {
        room(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.me.userId").value(minji.getId()))
                .andExpect(jsonPath("$.me.studying").value(false))
                .andExpect(jsonPath("$.me.todaySeconds").value(0))
                .andExpect(jsonPath("$.partner.userId").value(junho.getId()))
                .andExpect(jsonPath("$.partner.studying").value(false));
    }

    @Test
    void 시작하면_상대에게도_공부_중과_흐른_시간이_보인다() throws Exception {
        start(minji).andExpect(status().isOk()).andExpect(jsonPath("$.me.studying").value(true));

        setNow(MONDAY.atTime(9, 10));

        room(junho)
                .andExpect(jsonPath("$.partner.studying").value(true))
                .andExpect(jsonPath("$.partner.sessionSeconds").value(600))
                .andExpect(jsonPath("$.partner.todaySeconds").value(600))
                .andExpect(jsonPath("$.me.studying").value(false));
    }

    @Test
    void 그만하면_시간이_저장되고_다시_하면_더해진다() throws Exception {
        start(minji);
        setNow(MONDAY.atTime(9, 30));
        stop(minji)
                .andExpect(jsonPath("$.me.studying").value(false))
                .andExpect(jsonPath("$.me.sessionSeconds").value(0))
                .andExpect(jsonPath("$.me.todaySeconds").value(1800));

        setNow(MONDAY.atTime(10, 0));
        start(minji);
        setNow(MONDAY.atTime(10, 5));

        room(minji)
                .andExpect(jsonPath("$.me.sessionSeconds").value(300))
                .andExpect(jsonPath("$.me.todaySeconds").value(2100));
    }

    @Test
    void 두_번_시작해도_타이머는_하나이고_공부_중이_아닐_때_그만해도_괜찮다() throws Exception {
        start(minji);
        setNow(MONDAY.atTime(9, 10));
        start(minji).andExpect(status().isOk()).andExpect(jsonPath("$.me.sessionSeconds").value(600));
        assertThat(studySessionRepository.findByUserId(minji.getId())).hasSize(1);

        stop(minji);
        stop(minji).andExpect(status().isOk()).andExpect(jsonPath("$.me.todaySeconds").value(600));
    }

    @Test
    void 이번_기록을_지우면_켜진_시간만_사라진다() throws Exception {
        study(minji, MONDAY.atTime(9, 0), 30);
        setNow(MONDAY.atTime(10, 0));
        start(minji);
        setNow(MONDAY.atTime(15, 0));

        discard(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.me.studying").value(false))
                .andExpect(jsonPath("$.me.todaySeconds").value(1800));
        discard(minji).andExpect(status().isOk()).andExpect(jsonPath("$.me.todaySeconds").value(1800));
        assertThat(studySessionRepository.findByUserId(minji.getId())).hasSize(1);
    }

    @Test
    void 자정을_넘기면_날짜별로_나눠_센다() throws Exception {
        setNow(MONDAY.atTime(23, 50));
        start(minji);
        setNow(MONDAY.plusDays(1).atTime(0, 20));

        room(minji)
                .andExpect(jsonPath("$.me.sessionSeconds").value(1800))
                .andExpect(jsonPath("$.me.todaySeconds").value(1200));
        week(minji)
                .andExpect(jsonPath("$.me.dailySeconds", contains(600, 1200, 0, 0, 0, 0, 0)))
                .andExpect(jsonPath("$.me.totalSeconds").value(1800))
                .andExpect(jsonPath("$.me.streakDays").value(2));
    }

    @Test
    void 이번_주_현황은_월요일부터이고_지난주는_빠진다() throws Exception {
        study(minji, MONDAY.minusDays(1).atTime(20, 0), 60);
        study(minji, MONDAY.atTime(20, 0), 30);
        study(junho, MONDAY.plusDays(2).atTime(20, 0), 10);
        setNow(MONDAY.plusDays(2).atTime(22, 0));

        week(minji)
                .andExpect(jsonPath("$.weekStart").value("2026-12-21"))
                .andExpect(jsonPath("$.today").value("2026-12-23"))
                .andExpect(jsonPath("$.me.dailySeconds", contains(1800, 0, 0, 0, 0, 0, 0)))
                .andExpect(jsonPath("$.partner.dailySeconds", contains(0, 0, 600, 0, 0, 0, 0)));
    }

    @Test
    void 연속_일수는_오늘_안_했으면_어제까지_세고_하루_비면_끊긴다() throws Exception {
        study(minji, MONDAY.minusDays(2).atTime(20, 0), 10);
        study(minji, MONDAY.minusDays(1).atTime(20, 0), 10);
        study(minji, MONDAY.atTime(20, 0), 10);

        setNow(MONDAY.plusDays(1).atTime(9, 0));
        week(minji).andExpect(jsonPath("$.me.streakDays").value(3));

        setNow(MONDAY.plusDays(2).atTime(9, 0));
        week(minji).andExpect(jsonPath("$.me.streakDays").value(0));
    }

    @Test
    void 시작하자마자_그만한_기록은_연속_일수에_넣지_않는다() throws Exception {
        study(minji, MONDAY.atTime(20, 0), 0);

        week(minji).andExpect(jsonPath("$.me.streakDays").value(0));
    }

    @Test
    void 커플이_아니면_NOT_COUPLED이고_토큰이_없으면_401() throws Exception {
        User alone = newUser();
        room(alone).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
        start(alone).andExpect(status().isNotFound());
        week(alone).andExpect(status().isNotFound());
        mockMvc.perform(post("/api/study/start")).andExpect(status().isUnauthorized());
    }

    // ---------- 도우미 ----------

    private void study(User user, LocalDateTime from, int minutes) throws Exception {
        setNow(from);
        start(user);
        setNow(from.plusMinutes(minutes));
        stop(user);
    }

    private void setNow(LocalDateTime now) {
        when(clock.instant()).thenReturn(now.atZone(SEOUL).toInstant());
        when(clock.getZone()).thenReturn(SEOUL);
    }

    private ResultActions room(User user) throws Exception {
        return mockMvc.perform(get("/api/study/room").header("Authorization", bearer(user)));
    }

    private ResultActions start(User user) throws Exception {
        return mockMvc.perform(post("/api/study/start").header("Authorization", bearer(user)));
    }

    private ResultActions stop(User user) throws Exception {
        return mockMvc.perform(post("/api/study/stop").header("Authorization", bearer(user)));
    }

    private ResultActions discard(User user) throws Exception {
        return mockMvc.perform(post("/api/study/discard").header("Authorization", bearer(user)));
    }

    private ResultActions week(User user) throws Exception {
        return mockMvc.perform(get("/api/study/week").header("Authorization", bearer(user)));
    }

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "study-" + SEQ.incrementAndGet(), null));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
