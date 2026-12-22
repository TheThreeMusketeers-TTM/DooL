package com.dool.domain.calendar;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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

    // ---------- 월별 일정 조회 (R) ----------

    @Test
    void 월별_일정_조회는_해당_월과_겹치는_연속_일정까지_포함하고_다른_커플_일정은_제외한다() throws Exception {
        // 11월 말~12월 초 걸치는 일정 (12월 포함)
        create(minji, """
                {"title":"월초 여행","startDate":"2026-11-30","endDate":"2026-12-02","category":"TRAVEL"}
                """).andExpect(status().isCreated());
        // 12월 단일 일정 (12월 포함)
        create(minji, """
                {"title":"파스타 데이트","startDate":"2026-12-15","category":"DATE"}
                """).andExpect(status().isCreated());
        // 12월 말~1월 초 걸치는 일정 (12월, 1월 모두 포함)
        create(junho, """
                {"title":"연말 호캉스","startDate":"2026-12-31","endDate":"2027-01-03","category":"ANNIVERSARY"}
                """).andExpect(status().isCreated());
        // 1월 단일 일정 (12월 제외, 1월 포함)
        create(minji, """
                {"title":"새해 첫 데이트","startDate":"2027-01-05","category":"DATE"}
                """).andExpect(status().isCreated());

        // 다른 커플의 12월 일정 (제외)
        User a = newUser("가", Gender.FEMALE);
        User b = newUser("나", Gender.MALE);
        coupleRepository.save(Couple.connect(a, b, NOW.minusDays(5)));
        create(a, """
                {"title":"다른 커플 일정","startDate":"2026-12-15","category":"DATE"}
                """).andExpect(status().isCreated());

        monthly(minji, 2026, 12)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.year").value(2026))
                .andExpect(jsonPath("$.month").value(12))
                .andExpect(jsonPath("$.events.length()").value(3))
                .andExpect(jsonPath("$.events[0].title").value("월초 여행"))
                .andExpect(jsonPath("$.events[1].title").value("파스타 데이트"))
                .andExpect(jsonPath("$.events[2].title").value("연말 호캉스"));

        monthly(junho, 2027, 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.year").value(2027))
                .andExpect(jsonPath("$.month").value(1))
                .andExpect(jsonPath("$.events.length()").value(2))
                .andExpect(jsonPath("$.events[0].title").value("연말 호캉스"))
                .andExpect(jsonPath("$.events[1].title").value("새해 첫 데이트"));
    }

    @Test
    void 월별_조회_시_개인_일정은_조회자에_따라_색상과_수정_가능_여부가_다르게_반환된다() throws Exception {
        create(minji, """
                {"title":"민지 치과","startDate":"2026-12-10","category":"PERSONAL"}
                """).andExpect(status().isCreated());
        create(junho, """
                {"title":"준호 미용실","startDate":"2026-12-12","category":"PERSONAL"}
                """).andExpect(status().isCreated());
        create(junho, """
                {"title":"공동 데이트","startDate":"2026-12-14","category":"DATE"}
                """).andExpect(status().isCreated());

        // 민지 시점: 민지 개인(노랑, 수정가능) / 준호 개인(살구, 수정불가) / 공동(초록, 수정가능)
        monthly(minji, 2026, 12)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.events[0].title").value("민지 치과"))
                .andExpect(jsonPath("$.events[0].colorCode").value("#F5C451"))
                .andExpect(jsonPath("$.events[0].editable").value(true))
                .andExpect(jsonPath("$.events[1].title").value("준호 미용실"))
                .andExpect(jsonPath("$.events[1].colorCode").value("#FF9E7D"))
                .andExpect(jsonPath("$.events[1].editable").value(false))
                .andExpect(jsonPath("$.events[2].title").value("공동 데이트"))
                .andExpect(jsonPath("$.events[2].colorCode").value("#A1CE5D"))
                .andExpect(jsonPath("$.events[2].editable").value(true));

        // 준호 시점: 민지 개인(살구, 수정불가) / 준호 개인(노랑, 수정가능) / 공동(초록, 수정가능)
        monthly(junho, 2026, 12)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.events[0].title").value("민지 치과"))
                .andExpect(jsonPath("$.events[0].colorCode").value("#FF9E7D"))
                .andExpect(jsonPath("$.events[0].editable").value(false))
                .andExpect(jsonPath("$.events[1].title").value("준호 미용실"))
                .andExpect(jsonPath("$.events[1].colorCode").value("#F5C451"))
                .andExpect(jsonPath("$.events[1].editable").value(true))
                .andExpect(jsonPath("$.events[2].title").value("공동 데이트"))
                .andExpect(jsonPath("$.events[2].editable").value(true));
    }

    @Test
    void 일정이_없는_달은_빈_목록을_반환한다() throws Exception {
        monthly(minji, 2026, 8)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.year").value(2026))
                .andExpect(jsonPath("$.month").value(8))
                .andExpect(jsonPath("$.events").isArray())
                .andExpect(jsonPath("$.events").isEmpty());
    }

    @Test
    void 월별_조회_파라미터가_누락되거나_잘못되면_INVALID_INPUT() throws Exception {
        mockMvc.perform(get("/api/calendar/events").header("Authorization", bearer(minji)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        mockMvc.perform(get("/api/calendar/events?year=2026&month=13").header("Authorization", bearer(minji)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        mockMvc.perform(get("/api/calendar/events?year=2026&month=0").header("Authorization", bearer(minji)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        mockMvc.perform(get("/api/calendar/events?year=abc&month=12").header("Authorization", bearer(minji)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 커플이_아니면_월별_조회도_NOT_COUPLED() throws Exception {
        User single = newUser("혼자", Gender.FEMALE);

        monthly(single, 2026, 12)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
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

    private ResultActions monthly(User user, int year, int month) throws Exception {
        return mockMvc.perform(get("/api/calendar/events")
                .header("Authorization", bearer(user))
                .param("year", String.valueOf(year))
                .param("month", String.valueOf(month)));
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
