package com.dool.domain.notification;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.notification.entity.NotificationType;
import com.dool.domain.notification.service.NotificationService;
import com.dool.domain.pet.event.PetLeveledUpEvent;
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
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 알림 API (DL-87) */
@SpringBootTest
@Transactional
class NotificationApiTest {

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

    @Autowired
    private ApplicationEventPublisher eventPublisher;

    @Autowired
    private NotificationService notificationService;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        setNow(TODAY.atTime(9, 0));
        minji = newUser();
        junho = newUser();
        couple = coupleRepository.save(Couple.connect(minji, junho, TODAY.atTime(8, 0)));
    }

    @Test
    void 편지는_도착해야_알림에_보이고_읽으면_안_읽은_수가_줄어든다() throws Exception {
        letter(null);
        letter(TODAY.plusDays(3));

        list(junho).andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].type").value("LETTER"));
        list(minji).andExpect(jsonPath("$.items", hasSize(0)));
        home(junho).andExpect(jsonPath("$.unreadNotifications").value(1));

        long id = firstId(junho);
        send(junho, post("/api/notifications/" + id + "/read")).andExpect(jsonPath("$.readAt").exists());
        home(junho).andExpect(jsonPath("$.unreadNotifications").value(0));

        setNow(TODAY.plusDays(3).atTime(0, 0));

        list(junho).andExpect(jsonPath("$.items", hasSize(2)));
        home(junho).andExpect(jsonPath("$.unreadNotifications").value(1));
    }

    @Test
    void 모두_읽음과_남의_알림() throws Exception {
        letter(null);
        letter(null);

        send(minji, post("/api/notifications/" + firstId(junho) + "/read")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOTIFICATION_NOT_FOUND"));
        send(junho, post("/api/notifications/read-all")).andExpect(status().isNoContent());

        home(junho).andExpect(jsonPath("$.unreadNotifications").value(0));
    }

    @Test
    void 고른_알림만_지우고_남의_알림은_지우지_못한다() throws Exception {
        letter(null);
        letter(null);
        long id = firstId(junho);

        delete(minji, "[" + id + "]").andExpect(status().isNoContent());
        list(junho).andExpect(jsonPath("$.items", hasSize(2)));

        delete(junho, "[" + id + "]").andExpect(status().isNoContent());
        list(junho).andExpect(jsonPath("$.items", hasSize(1)));
        delete(junho, "[]").andExpect(status().isBadRequest());
    }

    @Test
    void 스무개씩_이어_받고_읽음으로_거른다() throws Exception {
        for (int i = 0; i < 25; i++) {
            notificationService.send(junho, NotificationType.LETTER, "알림 " + i, null);
        }
        String body = list(junho).andExpect(jsonPath("$.items", hasSize(20)))
                .andExpect(jsonPath("$.hasNext").value(true))
                .andExpect(jsonPath("$.unreadCount").value(25))
                .andReturn().getResponse().getContentAsString();
        String beforeAt = com.jayway.jsonpath.JsonPath.read(body, "$.items[19].createdAt");
        int beforeId = com.jayway.jsonpath.JsonPath.read(body, "$.items[19].id");

        // 앞쪽 것을 지워도 다음 묶음은 빠지지 않는다
        delete(junho, "[" + firstId(junho) + "]");
        send(junho, get("/api/notifications").param("beforeAt", beforeAt).param("beforeId", "" + beforeId))
                .andExpect(jsonPath("$.items", hasSize(5)))
                .andExpect(jsonPath("$.hasNext").value(false));

        send(junho, post("/api/notifications/" + firstId(junho) + "/read"));
        send(junho, get("/api/notifications").param("filter", "read")).andExpect(jsonPath("$.items", hasSize(1)));
        send(junho, get("/api/notifications").param("filter", "unread"))
                .andExpect(jsonPath("$.unreadCount").value(23));
        send(junho, get("/api/notifications").param("type", "STUDY")).andExpect(jsonPath("$.items", hasSize(0)));
        send(junho, get("/api/notifications").param("type", "LETTER")).andExpect(jsonPath("$.items", hasSize(20)));
        send(junho, get("/api/notifications").param("filter", "x")).andExpect(status().isBadRequest());
    }

    @Test
    void 상대의_공부는_하루_첫_번째만_알린다() throws Exception {
        for (int i = 0; i < 2; i++) {
            send(minji, post("/api/study/start")).andExpect(status().isOk());
            setNow(TODAY.atTime(10 + i, 0));
            send(minji, post("/api/study/stop")).andExpect(status().isOk());
        }

        list(junho).andExpect(jsonPath("$.items[*].type", contains("STUDY")));
        list(minji).andExpect(jsonPath("$.items", hasSize(0)));
    }

    @Test
    void 내기_결과는_두_사람에게_한_번_알린다() throws Exception {
        send(minji, put("/api/study/bet").contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"설거지\"}"))
                .andExpect(status().isOk());

        setNow(TODAY.plusDays(7).atTime(9, 0));
        send(minji, get("/api/study/bet")).andExpect(status().isOk());
        send(junho, get("/api/study/bet")).andExpect(status().isOk());

        list(minji).andExpect(jsonPath("$.items[*].type", contains("BET")));
        list(junho).andExpect(jsonPath("$.items[*].type", contains("BET")));
    }

    @Test
    void 펫_레벨업은_두_사람에게_알린다() throws Exception {
        eventPublisher.publishEvent(new PetLeveledUpEvent(couple.getId(), couple.getUser1().getId(), 1L, 3));

        list(minji).andExpect(jsonPath("$.items[0].message").value("펫이 Lv.3이 됐어요"));
        list(junho).andExpect(jsonPath("$.items[*].type", contains("PET")));
    }

    @Test
    void 삼십일이_지난_알림은_지운다() throws Exception {
        letter(null);

        setNow(TODAY.plusDays(31).atTime(4, 0));
        notificationService.deleteOld();

        list(junho).andExpect(jsonPath("$.items", hasSize(0)));
    }

    private void letter(LocalDate deliverOn) throws Exception {
        String body = "{\"title\":\"제목\",\"content\":\"안녕\""
                + (deliverOn == null ? "" : ",\"deliverOn\":\"" + deliverOn + "\"") + "}";
        send(minji, post("/api/letters").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
    }

    private ResultActions delete(User user, String ids) throws Exception {
        return send(user, post("/api/notifications/delete").contentType(MediaType.APPLICATION_JSON)
                .content("{\"ids\":" + ids + "}"));
    }

    private ResultActions list(User user) throws Exception {
        return send(user, get("/api/notifications")).andExpect(status().isOk());
    }

    private long firstId(User user) throws Exception {
        String body = list(user).andReturn().getResponse().getContentAsString();
        return ((Number) com.jayway.jsonpath.JsonPath.read(body, "$.items[0].id")).longValue();
    }

    private ResultActions home(User user) throws Exception {
        return send(user, get("/api/home")).andExpect(status().isOk());
    }

    private ResultActions send(User user, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + jwtProvider.createAccessToken(user.getId())));
    }

    private void setNow(LocalDateTime now) {
        when(clock.instant()).thenReturn(now.atZone(SEOUL).toInstant());
        when(clock.getZone()).thenReturn(SEOUL);
    }

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "noti-" + SEQ.incrementAndGet(), null));
    }
}
