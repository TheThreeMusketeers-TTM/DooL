package com.dool.domain.calendar;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.calendar.entity.CalendarCategory;
import com.dool.domain.calendar.entity.CalendarEvent;
import com.dool.domain.calendar.repository.CalendarEventRepository;
import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import com.jayway.jsonpath.JsonPath;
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
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 공유 캘린더 일정 CRUD API (DL-59) */
@SpringBootTest
@Transactional
class CalendarEventApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 22, 20, 30);

    @MockitoBean
    private Clock clock;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private CalendarEventRepository calendarEventRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        setNow(NOW);
        minji = newUser("민지", Gender.FEMALE);
        junho = newUser("준호", Gender.MALE);
        couple = coupleRepository.save(Couple.connect(minji, junho, NOW.minusDays(10)));
    }

    // ---------- 일정 등록 (C) ----------

    @Test
    void 단일_일정을_등록하면_201과_저장된_일정이_반환된다() throws Exception {
        String body = """
                {
                  "title": "  저녁 파스타 데이트  ",
                  "startDate": "2026-12-22",
                  "category": "DATE",
                  "memo": "연남동 7시 예약"
                }
                """;

        ResultActions result = create(minji, body)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.coupleId").value(couple.getId()))
                .andExpect(jsonPath("$.creatorId").value(minji.getId()))
                .andExpect(jsonPath("$.creatorNickname").value("민지"))
                .andExpect(jsonPath("$.category").value("DATE"))
                .andExpect(jsonPath("$.colorCode").value("#A1CE5D"))
                .andExpect(jsonPath("$.title").value("저녁 파스타 데이트"))
                .andExpect(jsonPath("$.startDate").value("2026-12-22"))
                .andExpect(jsonPath("$.endDate").doesNotExist())
                .andExpect(jsonPath("$.memo").value("연남동 7시 예약"))
                .andExpect(jsonPath("$.editable").value(true))
                .andExpect(jsonPath("$.createdAt").value("2026-12-22T20:30:00"))
                .andExpect(jsonPath("$.updatedAt").doesNotExist());

        long id = eventIdOf(result);
        CalendarEvent saved = calendarEventRepository.findById(id).orElseThrow();
        assertThat(saved.getCreator().getId()).isEqualTo(minji.getId());
        assertThat(saved.getEndDate()).isNull();
    }

    @Test
    void 연속_일정을_등록하면_startDate와_endDate가_함께_저장된다() throws Exception {
        String body = """
                {
                  "title": "연말·새해 호캉스",
                  "startDate": "2026-12-31",
                  "endDate": "2027-01-03",
                  "category": "TRAVEL"
                }
                """;

        create(junho, body)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.creatorId").value(junho.getId()))
                .andExpect(jsonPath("$.category").value("TRAVEL"))
                .andExpect(jsonPath("$.colorCode").value("#64B5F6"))
                .andExpect(jsonPath("$.startDate").value("2026-12-31"))
                .andExpect(jsonPath("$.endDate").value("2027-01-03"))
                .andExpect(jsonPath("$.memo").doesNotExist());
    }

    @Test
    void 시작일과_종료일이_같으면_단일_일정으로_정규화된다() throws Exception {
        String body = """
                {
                  "title": "크리스마스",
                  "startDate": "2026-12-25",
                  "endDate": "2026-12-25",
                  "category": "ANNIVERSARY"
                }
                """;

        create(minji, body)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.startDate").value("2026-12-25"))
                .andExpect(jsonPath("$.endDate").doesNotExist());
    }

    @Test
    void 개인_일정을_등록하면_내_개인_일정_기준색으로_저장된다() throws Exception {
        String body = """
                {
                  "title": "치과 검진",
                  "startDate": "2026-12-24",
                  "category": "PERSONAL",
                  "colorCode": "#123456"
                }
                """;

        ResultActions result = create(minji, body)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.category").value("PERSONAL"))
                .andExpect(jsonPath("$.colorCode").value(CalendarCategory.PERSONAL.getDefaultColor()))
                .andExpect(jsonPath("$.editable").value(true));

        CalendarEvent saved = calendarEventRepository.findById(eventIdOf(result)).orElseThrow();
        assertThat(saved.getColorCode()).isEqualTo("#F5C451");
    }

    @Test
    void 제목이_비었거나_30자를_넘으면_INVALID_INPUT() throws Exception {
        create(minji, """
                {"title":"   ","startDate":"2026-12-22","category":"DATE"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        create(minji, """
                {"title":"%s","startDate":"2026-12-22","category":"DATE"}
                """.formatted("가".repeat(31)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        create(minji, """
                {"title":"%s","startDate":"2026-12-22","category":"DATE"}
                """.formatted("가".repeat(30)))
                .andExpect(status().isCreated());
    }

    @Test
    void 종료일이_시작일보다_빠르거나_날짜_색상_메모_형식이_틀리면_INVALID_INPUT() throws Exception {
        // 종료일 < 시작일
        create(minji, """
                {"title":"부산 여행","startDate":"2026-12-24","endDate":"2026-12-21","category":"TRAVEL"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        // 잘못된 날짜 형식
        create(minji, """
                {"title":"데이트","startDate":"2026-13-40","category":"DATE"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        // 잘못된 색상 형식
        create(minji, """
                {"title":"데이트","startDate":"2026-12-22","category":"DATE","colorCode":"red"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        // 메모 81자 초과
        create(minji, """
                {"title":"데이트","startDate":"2026-12-22","category":"DATE","memo":"%s"}
                """.formatted("메".repeat(81)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        // 카테고리 누락
        create(minji, """
                {"title":"데이트","startDate":"2026-12-22"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 커플이_아니면_NOT_COUPLED() throws Exception {
        User single = newUser("혼자", Gender.FEMALE);

        create(single, """
                {"title":"혼자 일정","startDate":"2026-12-22","category":"PERSONAL"}
                """)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    @Test
    void 로그인_토큰이_없으면_UNAUTHORIZED() throws Exception {
        mockMvc.perform(post("/api/calendar/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"데이트","startDate":"2026-12-22","category":"DATE"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    // ---------- 도우미 ----------

    private void setNow(LocalDateTime seoulTime) {
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(seoulTime.atZone(SEOUL).toInstant());
    }

    private User newUser(String nickname, Gender gender) {
        User user = User.ofSocial(Provider.KAKAO, "cal-api-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, gender);
        return userRepository.save(user);
    }

    private ResultActions create(User user, String body) throws Exception {
        return mockMvc.perform(post("/api/calendar/events")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private long eventIdOf(ResultActions result) throws Exception {
        String body = result.andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
