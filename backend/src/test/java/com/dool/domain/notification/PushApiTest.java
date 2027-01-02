package com.dool.domain.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.notification.entity.NotificationType;
import com.dool.domain.notification.push.ExpoPushClient;
import com.dool.domain.notification.push.PushDispatcher;
import com.dool.domain.notification.push.PushMessage;
import com.dool.domain.notification.repository.PushTokenRepository;
import com.dool.domain.notification.service.NotificationService;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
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

/** 푸시와 알림 설정 API (DL-89) */
@SpringBootTest
@Transactional
class PushApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDateTime NOON = LocalDateTime.of(2026, 12, 17, 12, 0);
    private static final String TOKEN = "ExponentPushToken[abc]";

    @MockitoBean
    private Clock clock;

    @MockitoBean
    private ExpoPushClient client;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PushTokenRepository pushTokenRepository;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private PushDispatcher dispatcher;

    private MockMvc mockMvc;
    private User minji;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        setNow(NOON);
        minji = userRepository.save(User.ofSocial(Provider.KAKAO, "push-" + SEQ.incrementAndGet(), null));
        token(minji, "/api/notifications/tokens", TOKEN).andExpect(status().isNoContent());
    }

    @Test
    void 새_알림은_등록한_기기로_한_번만_보낸다() {
        notify("편지가 왔어요");
        dispatcher.dispatch();

        assertThat(sent()).extracting(PushMessage::to, PushMessage::body)
                .containsExactly(org.assertj.core.groups.Tuple.tuple(TOKEN, "편지가 왔어요"));
        clearInvocations(client);
        dispatcher.dispatch();
        verifyNoInteractions(client);
    }

    @Test
    void 예약된_알림은_때가_되어야_보내고_오래_지난_것은_보내지_않는다() {
        notificationService.send(minji, NotificationType.LETTER, "예약", null, NOON.plusDays(1));
        notificationService.send(minji, NotificationType.LETTER, "지난 것", null, NOON.minusHours(2));
        dispatcher.dispatch();
        verifyNoInteractions(client);

        setNow(NOON.plusDays(1));
        dispatcher.dispatch();
        assertThat(sent()).extracting(PushMessage::body).containsExactly("예약");
    }

    @Test
    void 전체나_종류를_끄면_보내지_않고_목록에는_남는다() throws Exception {
        settings("{\"pushOn\":true,\"types\":{\"STUDY\":false}}")
                .andExpect(jsonPath("$.types.STUDY").value(false))
                .andExpect(jsonPath("$.types.LETTER").value(true));
        notificationService.send(minji, NotificationType.STUDY, "공부", null);
        dispatcher.dispatch();
        verifyNoInteractions(client);

        settings("{\"pushOn\":false}");
        notify("편지");
        dispatcher.dispatch();
        verifyNoInteractions(client);

        send(minji, get("/api/notifications")).andExpect(jsonPath("$.items.length()").value(2));
    }

    @Test
    void 방해_금지_시간에는_보내지_않는다() throws Exception {
        settings("{\"pushOn\":true,\"quietStart\":\"23:00\",\"quietEnd\":\"08:00\"}")
                .andExpect(jsonPath("$.quietStart").value("23:00:00"));

        setNow(NOON.withHour(2));
        notify("새벽");
        dispatcher.dispatch();
        verifyNoInteractions(client);

        setNow(NOON.withHour(8));
        notify("아침");
        dispatcher.dispatch();
        assertThat(sent()).extracting(PushMessage::body).containsExactly("아침");
    }

    @Test
    void 방해_금지에_걸린_예약_편지는_끝난_뒤에_보낸다() throws Exception {
        settings("{\"pushOn\":true,\"quietStart\":\"23:00\",\"quietEnd\":\"08:00\"}");
        LocalDateTime midnight = NOON.plusDays(1).toLocalDate().atStartOfDay();
        notificationService.send(minji, NotificationType.LETTER, "예약 편지", null, midnight);

        setNow(midnight);
        dispatcher.dispatch();
        verifyNoInteractions(client);

        setNow(midnight.withHour(8));
        dispatcher.dispatch();
        assertThat(sent()).extracting(PushMessage::body).containsExactly("예약 편지");
    }

    @Test
    void 쓸_수_없는_토큰은_지운다() {
        when(client.send(anyList())).thenReturn(List.of(TOKEN));
        notify("편지");
        dispatcher.dispatch();

        assertThat(pushTokenRepository.findByUserId(minji.getId())).isEmpty();
    }

    @Test
    void 토큰은_형식을_확인하고_내_것만_지운다() throws Exception {
        User junho = userRepository.save(User.ofSocial(Provider.KAKAO, "push-" + SEQ.incrementAndGet(), null));
        token(minji, "/api/notifications/tokens", "abc").andExpect(status().isBadRequest());

        token(junho, "/api/notifications/tokens/delete", TOKEN).andExpect(status().isNoContent());
        assertThat(pushTokenRepository.findByUserId(minji.getId())).hasSize(1);

        token(junho, "/api/notifications/tokens", TOKEN);
        assertThat(pushTokenRepository.findByUserId(minji.getId())).isEmpty();
        token(junho, "/api/notifications/tokens/delete", TOKEN);
        assertThat(pushTokenRepository.findByUserId(junho.getId())).isEmpty();
    }

    @Test
    void 방해_금지는_시작과_끝이_함께_있어야_한다() throws Exception {
        send(minji, put("/api/notifications/settings").contentType(MediaType.APPLICATION_JSON)
                .content("{\"pushOn\":true,\"quietStart\":\"23:00\"}")).andExpect(status().isBadRequest());
    }

    private void notify(String message) {
        notificationService.send(minji, NotificationType.LETTER, message, null);
    }

    @SuppressWarnings("unchecked")
    private List<PushMessage> sent() {
        ArgumentCaptor<List<PushMessage>> captor = ArgumentCaptor.forClass(List.class);
        verify(client).send(captor.capture());
        return captor.getValue();
    }

    private ResultActions settings(String body) throws Exception {
        return send(minji, put("/api/notifications/settings").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
    }

    private ResultActions token(User user, String path, String token) throws Exception {
        return send(user, post(path).contentType(MediaType.APPLICATION_JSON).content("{\"token\":\"" + token + "\"}"));
    }

    private ResultActions send(User user, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + jwtProvider.createAccessToken(user.getId())));
    }

    private void setNow(LocalDateTime now) {
        when(clock.instant()).thenReturn(now.atZone(SEOUL).toInstant());
        when(clock.getZone()).thenReturn(SEOUL);
    }
}
