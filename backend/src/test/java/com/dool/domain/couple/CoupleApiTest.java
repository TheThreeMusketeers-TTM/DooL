package com.dool.domain.couple;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.InviteCode;
import com.dool.domain.couple.event.CoupleConnectedEvent;
import com.dool.domain.couple.repository.InviteCodeRepository;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@Transactional
@RecordApplicationEvents
class CoupleApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private InviteCodeRepository inviteCodeRepository;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private ApplicationEvents events;

    @Autowired
    private EntityManager entityManager;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    // ---------- 내 코드 ----------

    @Test
    void 내_코드를_받으면_6자리와_24시간이_나온다() throws Exception {
        User minji = newUser();

        String body = issueCode(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").isString())
                .andReturn().getResponse().getContentAsString();

        String code = codeOf(body);
        assertThat(code).hasSize(6).matches("[A-Z2-9]{6}");
        InviteCode saved = inviteCodeRepository.findByCodeForUpdate(code).orElseThrow();
        assertThat(saved.remainingSeconds(LocalDateTime.now(SEOUL))).isBetween(86_000L, 86_400L);
    }

    @Test
    void 쓸_수_있는_코드가_있으면_같은_코드를_다시_준다() throws Exception {
        User minji = newUser();

        String first = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());
        String second = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());

        assertThat(second).isEqualTo(first);
    }

    @Test
    void 코드가_만료됐으면_새_코드를_준다() throws Exception {
        User minji = newUser();
        InviteCode old = inviteCodeRepository.save(
                InviteCode.issue("OLD234", minji, LocalDateTime.now(SEOUL).minusHours(25)));

        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());

        assertThat(code).isNotEqualTo(old.getCode());
    }

    // ---------- 연결 ----------

    @Test
    void 상대_코드로_연결하면_커플이_되고_서로_상대가_보인다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        setCharacter(minji, "민지", Gender.FEMALE);
        setCharacter(junho, "준호", Gender.MALE);
        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());

        connect(junho, code)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.connected").value(true))
                .andExpect(jsonPath("$.partner.nickname").value("민지"));

        mockMvc.perform(get("/api/couples/me").header("Authorization", bearer(minji)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.connected").value(true))
                .andExpect(jsonPath("$.partner.nickname").value("준호"));
        mockMvc.perform(get("/api/users/me").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.connected").value(true));
        assertThat(inviteCodeRepository.findByCodeForUpdate(code).orElseThrow().isUsed()).isTrue();
    }

    @Test
    void 연결되면_펫_알_지급용_이벤트가_한_번_나간다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());

        connect(junho, code).andExpect(status().isOk());

        assertThat(events.stream(CoupleConnectedEvent.class))
                .singleElement()
                .satisfies(e -> {
                    assertThat(e.user1Id()).isEqualTo(minji.getId());
                    assertThat(e.user2Id()).isEqualTo(junho.getId());
                });
    }

    @Test
    void 짝꿍이_탈퇴했던_사람이_코드를_만들어_연결되면_둘_다_partnerLeft가_false이다() throws Exception {
        User left = newLeftUser();
        User fresh = newUser();
        String code = codeOf(issueCode(left).andReturn().getResponse().getContentAsString());
        assertThat(partnerLeftInDb(left)).isTrue();

        connect(fresh, code).andExpect(status().isOk());

        assertThat(partnerLeftInDb(left)).isFalse();
        assertThat(partnerLeftInDb(fresh)).isFalse();
    }

    @Test
    void 짝꿍이_탈퇴했던_사람이_코드를_입력해_연결되면_둘_다_partnerLeft가_false이다() throws Exception {
        User fresh = newUser();
        User left = newLeftUser();
        String code = codeOf(issueCode(fresh).andReturn().getResponse().getContentAsString());

        connect(left, code).andExpect(status().isOk());

        assertThat(partnerLeftInDb(left)).isFalse();
        assertThat(partnerLeftInDb(fresh)).isFalse();
    }

    @Test
    void 연결에_실패하면_partnerLeft는_true_그대로이다() throws Exception {
        User left = newLeftUser();

        connect(left, "ZZZZZZ").andExpect(status().isNotFound());

        assertThat(partnerLeftInDb(left)).isTrue();
    }

    @Test
    void 성별이_같아도_연결된다() throws Exception {
        User a = newUser();
        User b = newUser();
        setCharacter(a, "하나", Gender.FEMALE);
        setCharacter(b, "두리", Gender.FEMALE);
        String code = codeOf(issueCode(a).andReturn().getResponse().getContentAsString());

        connect(b, code)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.connected").value(true));
    }

    @Test
    void 코드는_소문자로_넣어도_된다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());

        connect(junho, code.toLowerCase()).andExpect(status().isOk());
    }

    @Test
    void 연결_전에는_커플_상태가_연결_전으로_나온다() throws Exception {
        User minji = newUser();

        mockMvc.perform(get("/api/couples/me").header("Authorization", bearer(minji)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.connected").value(false))
                .andExpect(jsonPath("$.partner", nullValue()));
    }

    // ---------- 사귄 날 옮기기 ----------

    @Test
    void 사귄_날이_다르면_코드를_만든_사람_날짜로_옮긴다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        ReflectionTestUtils.setField(minji, "startDate", LocalDate.of(2025, 3, 1));
        ReflectionTestUtils.setField(junho, "startDate", LocalDate.of(2025, 4, 1));
        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());

        connect(junho, code).andExpect(jsonPath("$.startDate").value("2025-03-01"));
    }

    @Test
    void 코드를_만든_사람이_날짜를_비웠으면_입력한_사람_날짜로_옮긴다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        ReflectionTestUtils.setField(junho, "startDate", LocalDate.of(2025, 4, 1));
        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());

        connect(junho, code).andExpect(jsonPath("$.startDate").value("2025-04-01"));
    }

    @Test
    void 둘_다_날짜를_비웠으면_비운_채로_연결된다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());

        connect(junho, code)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate", nullValue()));
    }

    // ---------- 거부 ----------

    @Test
    void 만료된_코드는_거부한다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        inviteCodeRepository.save(
                InviteCode.issue("EXP234", minji, LocalDateTime.now(SEOUL).minusHours(25)));

        connect(junho, "EXP234")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVITE_CODE_EXPIRED"));
    }

    @Test
    void 이미_쓴_코드는_거부한다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        User other = newUser();
        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());
        connect(junho, code).andExpect(status().isOk());

        connect(other, code)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVITE_CODE_ALREADY_USED"));
    }

    @Test
    void 내_코드로_나와_연결할_수_없다() throws Exception {
        User minji = newUser();
        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());

        connect(minji, code)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("CANNOT_CONNECT_SELF"));
    }

    @Test
    void 이미_커플인_사람은_다시_연결할_수_없다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        User other = newUser();
        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());
        connect(junho, code).andExpect(status().isOk());
        String otherCode = codeOf(issueCode(other).andReturn().getResponse().getContentAsString());

        connect(junho, otherCode)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_COUPLED"));
    }

    @Test
    void 코드_주인이_이미_커플이면_연결할_수_없다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        User other = newUser();
        String spare = codeOf(issueCode(junho).andReturn().getResponse().getContentAsString());
        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());
        connect(junho, code).andExpect(status().isOk());

        // 준호가 연결 전에 받아 둔 코드로 다른 사람이 들어오려는 경우
        connect(other, spare)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PARTNER_ALREADY_COUPLED"));
    }

    @Test
    void 이미_커플이면_새_코드를_받을_수_없다() throws Exception {
        User minji = newUser();
        User junho = newUser();
        String code = codeOf(issueCode(minji).andReturn().getResponse().getContentAsString());
        connect(junho, code).andExpect(status().isOk());

        issueCode(minji)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_COUPLED"));
    }

    @Test
    void 없는_코드는_404() throws Exception {
        User junho = newUser();

        connect(junho, "ZZZZZZ")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("INVITE_CODE_NOT_FOUND"));
    }

    @Test
    void 코드가_6자리가_아니면_400() throws Exception {
        User junho = newUser();

        connect(junho, "ABC")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 토큰_없이는_코드를_받을_수_없다() throws Exception {
        mockMvc.perform(post("/api/couples/invite-code"))
                .andExpect(status().isUnauthorized());
    }

    // ---------- 도우미 ----------

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "couple-test-" + SEQ.incrementAndGet(), null));
    }

    private User newLeftUser() {
        User user = newUser();
        user.changePartnerLeft(true);
        return user;
    }

    /** DB에 저장된 값을 본다 */
    private boolean partnerLeftInDb(User user) {
        entityManager.flush();
        return (Boolean) entityManager.createQuery("select u.partnerLeft from User u where u.id = :id")
                .setParameter("id", user.getId())
                .getSingleResult();
    }

    private void setCharacter(User user, String nickname, Gender gender) {
        ReflectionTestUtils.setField(user, "nickname", nickname);
        ReflectionTestUtils.setField(user, "gender", gender);
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private ResultActions issueCode(User user) throws Exception {
        return mockMvc.perform(post("/api/couples/invite-code").header("Authorization", bearer(user)));
    }

    private ResultActions connect(User user, String code) throws Exception {
        return mockMvc.perform(post("/api/couples/connect")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"" + code + "\"}"));
    }

    private static String codeOf(String json) {
        int i = json.indexOf("\"code\":\"") + 8;
        return json.substring(i, json.indexOf('"', i));
    }
}
