package com.dool.domain.couple;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.event.StartDateChangedEvent;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 사귄 날 수정 API (DL-11) */
@SpringBootTest
@Transactional
@RecordApplicationEvents
class DdayApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private ApplicationEvents events;

    private MockMvc mockMvc;
    private User minji;
    private User junho;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        minji = newUser();
        junho = newUser();
        String body = mockMvc.perform(post("/api/couples/invite-code").header("Authorization", bearer(minji)))
                .andReturn().getResponse().getContentAsString();
        int i = body.indexOf("\"code\":\"") + 8;
        String code = body.substring(i, body.indexOf('"', i));
        mockMvc.perform(post("/api/couples/connect")
                        .header("Authorization", bearer(junho))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"" + code + "\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void 사귄_날을_바꾸면_바뀐_날짜와_디데이가_나온다() throws Exception {
        LocalDate today = LocalDate.now(SEOUL);
        LocalDate date = today.minusDays(99);

        update(minji, date.toString())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate").value(date.toString()))
                .andExpect(jsonPath("$.dday").value(100));
    }

    @Test
    void 사귄_날_당일은_1일째다() throws Exception {
        LocalDate today = LocalDate.now(SEOUL);

        update(minji, today.toString())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dday").value(1));
    }

    @Test
    void 바꾼_날짜가_저장되어_두_사람_모두에게_보인다() throws Exception {
        String date = LocalDate.now(SEOUL).minusDays(10).toString();

        update(minji, date).andExpect(status().isOk());

        mockMvc.perform(get("/api/couples/me").header("Authorization", bearer(junho)))
                .andExpect(jsonPath("$.startDate").value(date));
    }

    @Test
    void 두_사람_중_누구나_바꿀_수_있다() throws Exception {
        String date = LocalDate.now(SEOUL).minusDays(5).toString();

        update(junho, date)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate").value(date));
    }

    @Test
    void 오늘보다_뒤_날짜는_거부한다() throws Exception {
        String before = LocalDate.now(SEOUL).minusDays(3).toString();
        update(minji, before).andExpect(status().isOk());

        update(minji, LocalDate.now(SEOUL).plusDays(1).toString())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("START_DATE_IN_FUTURE"));

        mockMvc.perform(get("/api/couples/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.startDate").value(before));
    }

    @Test
    void 날짜_형식이_틀리거나_비면_400() throws Exception {
        mockMvc.perform(patch("/api/couples/me")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"startDate\":\"어제\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        mockMvc.perform(patch("/api/couples/me")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 커플이_아니면_바꿀_수_없다() throws Exception {
        User alone = newUser();

        update(alone, LocalDate.now(SEOUL).minusDays(1).toString())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    @Test
    void 토큰_없이는_바꿀_수_없다() throws Exception {
        mockMvc.perform(patch("/api/couples/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"startDate\":\"2025-03-01\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 바뀌면_상대_알림용_이벤트가_한_번_나간다() throws Exception {
        LocalDate date = LocalDate.now(SEOUL).minusDays(7);

        update(minji, date.toString()).andExpect(status().isOk());

        assertThat(events.stream(StartDateChangedEvent.class))
                .singleElement()
                .satisfies(e -> {
                    assertThat(e.changedByUserId()).isEqualTo(minji.getId());
                    assertThat(e.partnerUserId()).isEqualTo(junho.getId());
                    assertThat(e.startDate()).isEqualTo(date);
                });
    }

    @Test
    void 막힌_요청은_이벤트를_내지_않는다() throws Exception {
        update(minji, LocalDate.now(SEOUL).plusDays(1).toString()).andExpect(status().isBadRequest());

        assertThat(events.stream(StartDateChangedEvent.class)).isEmpty();
    }

    // ---------- 디데이 이름 ----------

    @Test
    void 처음에는_디데이_이름이_비어_있다() throws Exception {
        mockMvc.perform(get("/api/couples/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.ddayTitle", nullValue()));
    }

    @Test
    void 이름만_보내면_이름만_바뀌고_사귄_날은_그대로다() throws Exception {
        String date = LocalDate.now(SEOUL).minusDays(20).toString();
        update(minji, date).andExpect(status().isOk());

        send(junho, "{\"ddayTitle\":\"우리 사랑\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ddayTitle").value("우리 사랑"))
                .andExpect(jsonPath("$.startDate").value(date))
                .andExpect(jsonPath("$.dday").value(21));

        mockMvc.perform(get("/api/couples/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.ddayTitle").value("우리 사랑"))
                .andExpect(jsonPath("$.startDate").value(date));
        assertThat(events.stream(StartDateChangedEvent.class).count()).isEqualTo(1);
    }

    @Test
    void 날짜만_보내면_이름은_그대로다() throws Exception {
        send(minji, "{\"ddayTitle\":\"우리 사랑\"}").andExpect(status().isOk());

        update(minji, LocalDate.now(SEOUL).minusDays(1).toString())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ddayTitle").value("우리 사랑"));
    }

    @Test
    void 둘을_같이_보내면_같이_바뀐다() throws Exception {
        String date = LocalDate.now(SEOUL).minusDays(9).toString();

        send(minji, "{\"startDate\":\"" + date + "\",\"ddayTitle\":\"  두 사람  \"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate").value(date))
                .andExpect(jsonPath("$.dday").value(10))
                .andExpect(jsonPath("$.ddayTitle").value("두 사람"));
    }

    @Test
    void 이름을_빈_문자열로_보내면_지워서_기본_이름으로_돌아간다() throws Exception {
        send(minji, "{\"ddayTitle\":\"우리 사랑\"}").andExpect(status().isOk());

        send(minji, "{\"ddayTitle\":\"   \"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ddayTitle", nullValue()));
    }

    @Test
    void 이름은_20자까지만_된다() throws Exception {
        send(minji, "{\"ddayTitle\":\"" + "가".repeat(20) + "\"}").andExpect(status().isOk());

        send(minji, "{\"ddayTitle\":\"" + "가".repeat(21) + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 날짜가_막히면_이름도_바뀌지_않는다() throws Exception {
        send(minji, "{\"startDate\":\"" + LocalDate.now(SEOUL).plusDays(1) + "\",\"ddayTitle\":\"바뀌면 안 돼\"}")
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/couples/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.ddayTitle", nullValue()));
    }

    // ---------- 도우미 ----------

    private ResultActions send(User user, String json) throws Exception {
        return mockMvc.perform(patch("/api/couples/me")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }


    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "start-date-test-" + SEQ.incrementAndGet(), null));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private ResultActions update(User user, String startDate) throws Exception {
        return mockMvc.perform(patch("/api/couples/me")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"startDate\":\"" + startDate + "\"}"));
    }
}
