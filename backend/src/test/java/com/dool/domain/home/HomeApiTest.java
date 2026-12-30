package com.dool.domain.home;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.concurrent.atomic.AtomicInteger;
import org.hibernate.SessionFactory;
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

@SpringBootTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@Transactional
class HomeApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    private MockMvc mockMvc;
    private User minji;
    private User junho;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        minji = newUser();
        junho = newUser();
        connect(minji, junho);
    }

    @Test
    void 두_사람의_이름과_캐릭터가_나온다() throws Exception {
        saveCharacter(minji, "{\"nickname\":\"민지\",\"parts\":{\"body\":\"FEMALE\",\"hair\":\"BOB\"},\"colors\":{\"hairColor\":\"#794B36\"}}");
        saveCharacter(junho, "{\"nickname\":\"준호\",\"parts\":{\"body\":\"MALE\"}}");

        home(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.me.nickname").value("민지"))
                .andExpect(jsonPath("$.me.character.parts.hair").value("BOB"))
                .andExpect(jsonPath("$.me.character.colors.hairColor").value("#794B36"))
                .andExpect(jsonPath("$.partner.nickname").value("준호"))
                .andExpect(jsonPath("$.partner.character.parts.bottom").value("SHORTS"));

        home(junho)
                .andExpect(jsonPath("$.me.nickname").value("준호"))
                .andExpect(jsonPath("$.partner.nickname").value("민지"));
    }

    @Test
    void 캐릭터를_저장하지_않았으면_기본_모습이_나온다() throws Exception {
        home(minji)
                .andExpect(jsonPath("$.me.character.parts.hair").value("BOB"))
                .andExpect(jsonPath("$.partner.character.parts.hair").value("BOB"));
    }

    @Test
    void 디데이는_사귄_날을_1일째로_센다() throws Exception {
        LocalDate date = LocalDate.now(SEOUL).minusDays(99);
        mockMvc.perform(patch("/api/couples/me")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"startDate\":\"" + date + "\",\"ddayTitle\":\"우리\"}"))
                .andExpect(status().isOk());

        home(junho)
                .andExpect(jsonPath("$.dday.startDate").value(date.toString()))
                .andExpect(jsonPath("$.dday.dday").value(100))
                .andExpect(jsonPath("$.dday.ddayTitle").value("우리"));
    }

    @Test
    void 사귄_날이_비어_있으면_디데이도_비어_있다() throws Exception {
        home(minji)
                .andExpect(jsonPath("$.dday.startDate", nullValue()))
                .andExpect(jsonPath("$.dday.dday", nullValue()));
    }

    @Test
    void 처음_홈은_알과_기본_방이고_편지와_알림은_0이다() throws Exception {
        home(minji)
                .andExpect(jsonPath("$.coins").value(0))
                .andExpect(jsonPath("$.unreadNotifications").value(0))
                .andExpect(jsonPath("$.newLetters").value(0))
                .andExpect(jsonPath("$.pet.level").value(1))
                .andExpect(jsonPath("$.pet.kind", nullValue()))
                .andExpect(jsonPath("$.pet.snacks").value(0))
                .andExpect(jsonPath("$.pet.strokesLeft").value(3))
                .andExpect(jsonPath("$.pet.accessory", nullValue()))
                .andExpect(jsonPath("$.room.wall").value("WALL_BASIC"))
                .andExpect(jsonPath("$.room.floor").value("FLOOR_BASIC"))
                .andExpect(jsonPath("$.room.wallColor").value("#FCFCFC"))
                .andExpect(jsonPath("$.room.floorColor").value("#E3C7A2"))
                .andExpect(jsonPath("$.room.furniture.length()").value(1))
                .andExpect(jsonPath("$.room.furniture[0].item").value("RUG_ROUND"));
    }

    @Test
    void 커플이_아니면_홈_정보를_줄_수_없다() throws Exception {
        home(newUser())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    @Test
    void 토큰_없이는_볼_수_없다() throws Exception {
        mockMvc.perform(get("/api/home")).andExpect(status().isUnauthorized());
    }

    @Test
    void 쿼리가_사람_수만큼_늘지_않는다() throws Exception {
        saveCharacter(minji, "{\"nickname\":\"민지\",\"parts\":{\"body\":\"FEMALE\"}}");
        saveCharacter(junho, "{\"nickname\":\"준호\",\"parts\":{\"body\":\"MALE\"}}");
        entityManager.flush();
        entityManager.clear();
        var statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.clear();

        home(minji).andExpect(status().isOk());

        // 커플, 캐릭터(두 사람 한 번에), 펫, 쓰다듬기 횟수, 간식 준 횟수, 함께 사는 펫, 방, 새 편지 수, 안 읽은 알림 수. 사람 수가 늘어도 늘지 않는다
        assertThat(statistics.getPrepareStatementCount()).isBetween(1L, 9L);
    }

    // ---------- 도우미 ----------

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "home-test-" + SEQ.incrementAndGet(), null));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private ResultActions home(User user) throws Exception {
        return mockMvc.perform(get("/api/home").header("Authorization", bearer(user)));
    }

    private void saveCharacter(User user, String json) throws Exception {
        mockMvc.perform(put("/api/characters/me")
                        .header("Authorization", bearer(user))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isOk());
    }

    private void connect(User owner, User joiner) throws Exception {
        String body = mockMvc.perform(post("/api/couples/invite-code").header("Authorization", bearer(owner)))
                .andReturn().getResponse().getContentAsString();
        int i = body.indexOf("\"code\":\"") + 8;
        String code = body.substring(i, body.indexOf('"', i));
        mockMvc.perform(post("/api/couples/connect")
                        .header("Authorization", bearer(joiner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"" + code + "\"}"))
                .andExpect(status().isOk());
    }
}
