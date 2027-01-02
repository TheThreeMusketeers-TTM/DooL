package com.dool.domain.study;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.notification.repository.NotificationRepository;
import com.dool.domain.study.service.StudyBetScheduler;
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

/** 공부 체크리스트·내기 API (DL-71) */
@SpringBootTest
@Transactional
class StudyTodoBetApiTest {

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
    private JwtProvider jwtProvider;

    @Autowired
    private StudyBetScheduler studyBetScheduler;

    @Autowired
    private NotificationRepository notificationRepository;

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

    // ---------- 체크리스트 ----------

    @Test
    void 할_일을_더하면_나에게는_me_상대에게는_partner로_보인다() throws Exception {
        add(minji, "  영어 단어  ").andExpect(status().isCreated())
                .andExpect(jsonPath("$.content").value("영어 단어"))
                .andExpect(jsonPath("$.done").value(false));
        add(minji, "수학");

        todos(minji).andExpect(jsonPath("$.me[*].content", contains("영어 단어", "수학")))
                .andExpect(jsonPath("$.partner", hasSize(0)));
        todos(junho).andExpect(jsonPath("$.partner", hasSize(2)));
    }

    @Test
    void 내_할_일은_완료하고_지울_수_있고_상대_것은_404다() throws Exception {
        long id = idOf(add(minji, "영어 단어"));

        check(junho, id, true).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("STUDY_TODO_NOT_FOUND"));
        send(junho, delete("/api/study/todos/" + id)).andExpect(status().isNotFound());

        check(minji, id, true).andExpect(jsonPath("$.done").value(true));
        send(minji, delete("/api/study/todos/" + id)).andExpect(status().isNoContent());
        todos(minji).andExpect(jsonPath("$.me", hasSize(0)));
    }

    @Test
    void 다음_날에는_어제_할_일이_보이지_않는다() throws Exception {
        add(minji, "영어 단어");
        setNow(MONDAY.plusDays(1).atTime(0, 1));

        todos(minji).andExpect(jsonPath("$.today").value("2026-12-22"))
                .andExpect(jsonPath("$.me", hasSize(0)));
    }

    @Test
    void 빈_할_일과_50자가_넘는_할_일은_INVALID_INPUT() throws Exception {
        add(minji, "   ").andExpect(status().isBadRequest());
        add(minji, "가".repeat(51)).andExpect(status().isBadRequest());
        add(minji, "가".repeat(50)).andExpect(status().isCreated());
    }

    // ---------- 내기 ----------

    @Test
    void 이번_주_내기를_정하고_바꾼다() throws Exception {
        bet(minji).andExpect(jsonPath("$.weekStart").value("2026-12-21"))
                .andExpect(jsonPath("$.thisWeek").value(nullValue()))
                .andExpect(jsonPath("$.lastWeek").value(nullValue()));

        setBet(minji, "마라탕 사기").andExpect(jsonPath("$.thisWeek.content").value("마라탕 사기"));
        setBet(junho, "치킨 사기").andExpect(status().isOk());

        bet(minji).andExpect(jsonPath("$.thisWeek.content").value("치킨 사기"))
                .andExpect(jsonPath("$.thisWeek.settled").value(false));
        setBet(minji, " ").andExpect(status().isBadRequest());
    }

    @Test
    void 주가_끝나면_적게_공부한_사람이_진다() throws Exception {
        setBet(minji, "마라탕 사기");
        study(minji, MONDAY.atTime(20, 0), 30);
        study(junho, MONDAY.plusDays(6).atTime(20, 0), 40);

        setNow(MONDAY.plusDays(6).atTime(23, 59));
        bet(minji).andExpect(jsonPath("$.thisWeek.settled").value(false));

        setNow(MONDAY.plusWeeks(1).atTime(0, 0));
        bet(junho).andExpect(jsonPath("$.lastWeek.settled").value(true))
                .andExpect(jsonPath("$.lastWeek.loserId").value(minji.getId()))
                .andExpect(jsonPath("$.thisWeek").value(nullValue()));
    }

    @Test
    void 결과는_한_번_정하면_바뀌지_않고_같으면_진_사람이_없다() throws Exception {
        setBet(minji, "마라탕 사기");
        setNow(MONDAY.plusWeeks(1).atTime(9, 0));

        bet(minji).andExpect(jsonPath("$.lastWeek.settled").value(true))
                .andExpect(jsonPath("$.lastWeek.loserId").value(nullValue()));

        study(junho, MONDAY.plusWeeks(1).atTime(10, 0), 10);
        bet(minji).andExpect(jsonPath("$.lastWeek.loserId").value(nullValue()));
    }

    @Test
    void 일요일에_시작해_월요일까지_한_공부는_주마다_나눠_센다() throws Exception {
        setBet(minji, "마라탕 사기");
        study(minji, MONDAY.atTime(20, 0), 30);
        // 일요일 밤 10분 + 다음 주 50분
        study(junho, MONDAY.plusDays(6).atTime(23, 50), 60);

        setNow(MONDAY.plusWeeks(1).atTime(9, 0));
        bet(minji).andExpect(jsonPath("$.lastWeek.loserId").value(junho.getId()));
    }

    @Test
    void 주가_바뀔_때_켜진_타이머가_있으면_끝날_때까지_결과를_미룬다() throws Exception {
        setBet(minji, "마라탕 사기");
        study(junho, MONDAY.atTime(20, 0), 30);
        setNow(MONDAY.plusDays(6).atTime(20, 0));
        send(minji, post("/api/study/start"));

        setNow(MONDAY.plusWeeks(1).atTime(9, 0));
        bet(junho).andExpect(jsonPath("$.lastWeek.settled").value(false));

        // 켜 놓고 잊은 기록을 지우면 남은 시간만으로 정한다
        send(minji, post("/api/study/discard"));
        bet(junho).andExpect(jsonPath("$.lastWeek.settled").value(true))
                .andExpect(jsonPath("$.lastWeek.loserId").value(minji.getId()));
    }

    @Test
    void 하루가_지나도_켜져_있는_타이머는_빼고_결과를_정한다() throws Exception {
        setBet(minji, "마라탕 사기");
        study(junho, MONDAY.atTime(20, 0), 30);
        setNow(MONDAY.plusDays(6).atTime(20, 0));
        send(minji, post("/api/study/start"));

        setNow(MONDAY.plusWeeks(1).plusDays(1).atStartOfDay());
        bet(junho).andExpect(jsonPath("$.lastWeek.settled").value(true))
                .andExpect(jsonPath("$.lastWeek.loserId").value(minji.getId()));
    }

    @Test
    void 커플이_아니면_NOT_COUPLED() throws Exception {
        User alone = newUser();
        todos(alone).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
        add(alone, "영어").andExpect(status().isNotFound());
        bet(alone).andExpect(status().isNotFound());
        setBet(alone, "치킨").andExpect(status().isNotFound());
    }

    // ---------- 도우미 ----------

    private ResultActions todos(User user) throws Exception {
        return send(user, get("/api/study/todos"));
    }

    private ResultActions add(User user, String content) throws Exception {
        return send(user, post("/api/study/todos").contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"" + content + "\"}"));
    }

    private ResultActions check(User user, long id, boolean done) throws Exception {
        return send(user, patch("/api/study/todos/" + id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"done\":" + done + "}"));
    }

    @Test
    void 주가_바뀌면_조회하지_않아도_결과를_정하고_두_사람에게_한_번씩_알린다() throws Exception {
        setBet(minji, "마라탕 사기");
        long before = notificationRepository.count();
        studyBetScheduler.settleEndedBets();
        assertThat(notificationRepository.count()).isEqualTo(before);

        setNow(MONDAY.plusWeeks(1).atStartOfDay());
        studyBetScheduler.settleEndedBets();
        studyBetScheduler.settleEndedBets();

        assertThat(notificationRepository.count()).isEqualTo(before + 2);
        bet(minji).andExpect(jsonPath("$.lastWeek.settled").value(true));
    }

    @Test
    void 내기를_정하지_않은_주는_알리지_않는다() {
        long before = notificationRepository.count();
        setNow(MONDAY.plusWeeks(1).atStartOfDay());
        studyBetScheduler.settleEndedBets();
        assertThat(notificationRepository.count()).isEqualTo(before);
    }

    private ResultActions bet(User user) throws Exception {
        return send(user, get("/api/study/bet"));
    }

    private ResultActions setBet(User user, String content) throws Exception {
        return send(user, put("/api/study/bet").contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"" + content + "\"}"));
    }

    private void study(User user, LocalDateTime from, int minutes) throws Exception {
        setNow(from);
        send(user, post("/api/study/start"));
        setNow(from.plusMinutes(minutes));
        send(user, post("/api/study/stop"));
    }

    private ResultActions send(User user, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + jwtProvider.createAccessToken(user.getId())));
    }

    private long idOf(ResultActions result) throws Exception {
        String body = result.andReturn().getResponse().getContentAsString();
        int i = body.indexOf("\"id\":") + 5;
        return Long.parseLong(body.substring(i, body.indexOf(',', i)));
    }

    private void setNow(LocalDateTime now) {
        when(clock.instant()).thenReturn(now.atZone(SEOUL).toInstant());
        when(clock.getZone()).thenReturn(SEOUL);
    }

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "study-bet-" + SEQ.incrementAndGet(), null));
    }
}
