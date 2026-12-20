package com.dool.domain.couple;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@Transactional
class StartDateApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    // ---------- 저장 ----------

    @Test
    void 지난_날짜를_저장한다() throws Exception {
        User minji = newUser();

        saveStartDate(minji, "\"2025-03-01\"")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate").value("2025-03-01"));

        assertThat(userRepository.findById(minji.getId()).orElseThrow().getStartDate())
                .isEqualTo(LocalDate.of(2025, 3, 1));
    }

    @Test
    void 오늘_날짜는_저장된다() throws Exception {
        User minji = newUser();
        String today = LocalDate.now(SEOUL).toString();

        saveStartDate(minji, "\"" + today + "\"")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate").value(today));
    }

    @Test
    void 오늘_이후_날짜는_거부한다() throws Exception {
        User minji = newUser();
        String tomorrow = LocalDate.now(SEOUL).plusDays(1).toString();

        saveStartDate(minji, "\"" + tomorrow + "\"")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("START_DATE_IN_FUTURE"));
    }

    @Test
    void null을_보내면_비운다() throws Exception {
        User minji = newUser();
        saveStartDate(minji, "\"2025-03-01\"").andExpect(status().isOk());

        saveStartDate(minji, "null")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate", nullValue()));

        assertThat(userRepository.findById(minji.getId()).orElseThrow().getStartDate()).isNull();
    }

    @Test
    void 날짜를_빼고_보내도_비운다() throws Exception {
        User minji = newUser();
        saveStartDate(minji, "\"2025-03-01\"").andExpect(status().isOk());

        mockMvc.perform(put("/api/couples/start-date")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate", nullValue()));
    }

    @Test
    void 날짜_형식이_틀리면_400() throws Exception {
        User minji = newUser();

        saveStartDate(minji, "\"2025-13-40\"")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 이미_커플이면_여기서는_바꿀_수_없다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        connect(minji, junho);

        saveStartDate(minji, "\"2025-03-01\"")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_COUPLED"));
    }

    @Test
    void 토큰_없이는_저장할_수_없다() throws Exception {
        mockMvc.perform(put("/api/couples/start-date")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"startDate\":\"2025-03-01\"}"))
                .andExpect(status().isUnauthorized());
    }

    // ---------- 연결할 때 옮기기 ----------

    @Test
    void 둘이_다르게_저장했으면_코드를_만든_사람_날짜로_옮긴다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        saveStartDate(minji, "\"2025-03-01\"").andExpect(status().isOk());
        saveStartDate(junho, "\"2025-04-01\"").andExpect(status().isOk());

        connect(minji, junho).andExpect(jsonPath("$.startDate").value("2025-03-01"));
    }

    @Test
    void 코드를_만든_사람이_비웠으면_입력한_사람_날짜로_옮긴다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        saveStartDate(junho, "\"2025-04-01\"").andExpect(status().isOk());

        connect(minji, junho).andExpect(jsonPath("$.startDate").value("2025-04-01"));
    }

    @Test
    void 둘_다_비웠으면_비운_채로_연결된다() throws Exception {
        User minji = newUser();
        User junho = newUser();

        connect(minji, junho)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate", nullValue()));
    }

    // ---------- 도우미 ----------

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "start-date-test-" + SEQ.incrementAndGet(), null));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    /** dateJson은 "\"2025-03-01\"" 또는 "null" */
    private ResultActions saveStartDate(User user, String dateJson) throws Exception {
        return mockMvc.perform(put("/api/couples/start-date")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"startDate\":" + dateJson + "}"));
    }

    /** owner가 코드를 만들고 joiner가 입력해서 연결한다 */
    private ResultActions connect(User owner, User joiner) throws Exception {
        String body = mockMvc.perform(post("/api/couples/invite-code").header("Authorization", bearer(owner)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        int i = body.indexOf("\"code\":\"") + 8;
        String code = body.substring(i, body.indexOf('"', i));
        return mockMvc.perform(post("/api/couples/connect")
                .header("Authorization", bearer(joiner))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"" + code + "\"}"));
    }
}
