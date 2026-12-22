package com.dool.domain.qna;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.domain.qna.repository.QuestionRepository;
import com.dool.domain.user.entity.Gender;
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

/** 지난 문답·연속 기록 API (DL-46) */
@SpringBootTest
@Transactional
class QnaHistoryApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    /** 2026-12-21은 월요일이다 */
    private static final LocalDate MONDAY = LocalDate.of(2026, 12, 21);
    /** 테스트의 오늘: 목요일 */
    private static final LocalDate TODAY = MONDAY.plusDays(3);

    // CSV의 카테고리별 첫 질문 번호
    private static final long VALUES_Q = 1L;
    private static final long MEMORY_Q = 6L;
    private static final long DAILY_Q = 11L;
    private static final long PHOTO_Q = 16L;

    @MockitoBean
    private Clock clock;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private QuestionRepository questionRepository;

    @Autowired
    private CoupleQuestionRepository coupleQuestionRepository;

    @Autowired
    private AnswerRepository answerRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        setNow(TODAY.atTime(9, 0));
        minji = newUser("민지", Gender.FEMALE);
        junho = newUser("준호", Gender.MALE);
        couple = coupleRepository.save(Couple.connect(minji, junho, MONDAY.minusDays(30).atStartOfDay()));
    }

    // ---------- 지난 문답 ----------

    @Test
    void 받은_질문이_없으면_빈_목록과_0이다() throws Exception {
        history(minji, "")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answeredTogetherCount").value(0))
                .andExpect(jsonPath("$.items.length()").value(0));
    }

    @Test
    void 최신순으로_나오고_상태는_보는_사람_기준이다() throws Exception {
        CoupleQuestion q1 = assign(VALUES_Q, 1, MONDAY);
        CoupleQuestion q2 = assign(MEMORY_Q, 2, MONDAY.plusDays(1));
        CoupleQuestion q3 = assign(DAILY_Q, 3, MONDAY.plusDays(2));
        assign(PHOTO_Q, 4, MONDAY.plusDays(3)); // 아무도 안 답한 최근 질문
        bothAnswer(q1, MONDAY);
        answer(minji, q2, MONDAY.plusDays(1));
        answer(junho, q3, MONDAY.plusDays(2));

        history(minji, "")
                .andExpect(jsonPath("$.items.length()").value(3))
                .andExpect(jsonPath("$.items[0].no").value(3))
                .andExpect(jsonPath("$.items[0].status").value("PARTNER_ONLY"))
                .andExpect(jsonPath("$.items[0].bothAnsweredOn").doesNotExist())
                .andExpect(jsonPath("$.items[1].no").value(2))
                .andExpect(jsonPath("$.items[1].status").value("ME_ONLY"))
                .andExpect(jsonPath("$.items[2].no").value(1))
                .andExpect(jsonPath("$.items[2].status").value("BOTH"))
                .andExpect(jsonPath("$.items[2].coupleQuestionId").value(q1.getId()))
                .andExpect(jsonPath("$.items[2].date").value("2026-12-21"))
                .andExpect(jsonPath("$.items[2].category").value("VALUES"))
                .andExpect(jsonPath("$.items[2].type").value("TEXT"))
                .andExpect(jsonPath("$.items[2].content").value(q1.getQuestion().getContent()))
                .andExpect(jsonPath("$.items[2].bothAnsweredOn").value("2026-12-21"));

        history(junho, "")
                .andExpect(jsonPath("$.items[0].status").value("ME_ONLY"))
                .andExpect(jsonPath("$.items[1].status").value("PARTNER_ONLY"));
    }

    @Test
    void 아무도_안_답한_질문은_목록에서_빠진다() throws Exception {
        bothAnswer(assign(VALUES_Q, 1, MONDAY), MONDAY);
        assign(MEMORY_Q, 2, MONDAY.plusDays(1)); // 아무도 안 답한 지금 질문

        history(minji, "")
                .andExpect(jsonPath("$.answeredTogetherCount").value(1))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].no").value(1));
        history(minji, "?category=MEMORY").andExpect(jsonPath("$.items.length()").value(0));
    }

    @Test
    void 둘이_답한_질문_수는_둘_다_답한_질문만_세고_필터와_상관없다() throws Exception {
        bothAnswer(assign(VALUES_Q, 1, MONDAY), MONDAY);
        bothAnswer(assign(MEMORY_Q, 2, MONDAY.plusDays(1)), MONDAY.plusDays(1));
        answer(minji, assign(DAILY_Q, 3, MONDAY.plusDays(2)), MONDAY.plusDays(2));

        history(minji, "").andExpect(jsonPath("$.answeredTogetherCount").value(2));
        history(minji, "?category=DAILY")
                .andExpect(jsonPath("$.answeredTogetherCount").value(2))
                .andExpect(jsonPath("$.items.length()").value(1));
    }

    @Test
    void 카테고리로_거른다() throws Exception {
        bothAnswer(assign(VALUES_Q, 1, MONDAY), MONDAY);
        bothAnswer(assign(MEMORY_Q, 2, MONDAY.plusDays(1)), MONDAY.plusDays(1));
        bothAnswer(assign(DAILY_Q, 3, MONDAY.plusDays(2)), MONDAY.plusDays(2));
        answer(minji, assign(PHOTO_Q, 4, MONDAY.plusDays(3)), MONDAY.plusDays(3));

        history(minji, "?category=VALUES")
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].category").value("VALUES"));
        history(minji, "?category=MEMORY").andExpect(jsonPath("$.items[0].no").value(2));
        history(minji, "?category=DAILY").andExpect(jsonPath("$.items[0].no").value(3));
        history(minji, "?category=PHOTO")
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].type").value("PHOTO"));
    }

    @Test
    void 없는_카테고리는_INVALID_INPUT() throws Exception {
        history(minji, "?category=FOO")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 연도로_거르면_그_해에_받은_질문만_나온다() throws Exception {
        bothAnswer(assign(VALUES_Q, 1, LocalDate.of(2025, 12, 31)), LocalDate.of(2025, 12, 31));
        bothAnswer(assign(MEMORY_Q, 2, LocalDate.of(2026, 1, 2)), LocalDate.of(2026, 1, 2));
        answer(minji, assign(DAILY_Q, 3, MONDAY), MONDAY);

        history(minji, "?year=2025")
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].date").value("2025-12-31"));
        history(minji, "?year=2026")
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].no").value(3))
                .andExpect(jsonPath("$.items[1].no").value(2));
        history(minji, "?year=2026&category=MEMORY").andExpect(jsonPath("$.items.length()").value(1));
    }

    @Test
    void 다른_커플의_문답은_보이지_않는다() throws Exception {
        User a = newUser("가", Gender.FEMALE);
        User b = newUser("나", Gender.MALE);
        Couple other = coupleRepository.save(Couple.connect(a, b, MONDAY.atStartOfDay()));
        CoupleQuestion othersQuestion = coupleQuestionRepository.save(CoupleQuestion.of(
                other, questionRepository.findById(VALUES_Q).orElseThrow(), 1, MONDAY));
        answer(a, othersQuestion, MONDAY);
        answer(b, othersQuestion, MONDAY);

        history(minji, "").andExpect(jsonPath("$.items.length()").value(0));
    }

    // ---------- 연속 기록 ----------

    @Test
    void 기록이_없으면_0이고_이번_주_7일이_월요일부터_나온다() throws Exception {
        streak(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.streakDays").value(0))
                .andExpect(jsonPath("$.week.length()").value(7))
                .andExpect(jsonPath("$.week[0].date").value("2026-12-21"))
                .andExpect(jsonPath("$.week[0].dayOfWeek").value("MONDAY"))
                .andExpect(jsonPath("$.week[6].date").value("2026-12-27"))
                .andExpect(jsonPath("$.week[6].dayOfWeek").value("SUNDAY"))
                .andExpect(jsonPath("$.week[3].today").value(true))
                .andExpect(jsonPath("$.week[2].today").value(false))
                .andExpect(jsonPath("$.week[0].bothAnswered").value(false));
    }

    @Test
    void 오늘까지_매일_둘_다_답했으면_오늘을_포함해_센다() throws Exception {
        bothAnswer(assign(VALUES_Q, 1, TODAY.minusDays(2)), TODAY.minusDays(2));
        bothAnswer(assign(MEMORY_Q, 2, TODAY.minusDays(1)), TODAY.minusDays(1));
        bothAnswer(assign(DAILY_Q, 3, TODAY), TODAY);

        streak(minji).andExpect(jsonPath("$.streakDays").value(3));
    }

    @Test
    void 오늘_아직_둘_다_안_답했으면_어제까지의_기록이다() throws Exception {
        bothAnswer(assign(VALUES_Q, 1, TODAY.minusDays(2)), TODAY.minusDays(2));
        bothAnswer(assign(MEMORY_Q, 2, TODAY.minusDays(1)), TODAY.minusDays(1));
        answer(minji, assign(DAILY_Q, 3, TODAY), TODAY);

        streak(minji)
                .andExpect(jsonPath("$.streakDays").value(2))
                .andExpect(jsonPath("$.week[3].bothAnswered").value(false));
    }

    @Test
    void 하루라도_비면_다시_1일부터_센다() throws Exception {
        bothAnswer(assign(VALUES_Q, 1, TODAY.minusDays(4)), TODAY.minusDays(4));
        bothAnswer(assign(MEMORY_Q, 2, TODAY.minusDays(3)), TODAY.minusDays(3));
        // TODAY-2는 비었다
        bothAnswer(assign(DAILY_Q, 3, TODAY.minusDays(1)), TODAY.minusDays(1));

        streak(minji).andExpect(jsonPath("$.streakDays").value(1));
    }

    @Test
    void 어제도_오늘도_비었으면_0이다() throws Exception {
        bothAnswer(assign(VALUES_Q, 1, TODAY.minusDays(3)), TODAY.minusDays(3));
        bothAnswer(assign(MEMORY_Q, 2, TODAY.minusDays(2)), TODAY.minusDays(2));

        streak(minji).andExpect(jsonPath("$.streakDays").value(0));
    }

    @Test
    void 둘_다_답한_날은_두_번째_사람이_답한_날이다() throws Exception {
        CoupleQuestion q = assign(VALUES_Q, 1, TODAY.minusDays(2));
        answer(minji, q, TODAY.minusDays(2));
        answer(junho, q, TODAY); // 오늘 답해서 둘 다 답함

        streak(minji)
                .andExpect(jsonPath("$.streakDays").value(1))
                .andExpect(jsonPath("$.week[1].bothAnswered").value(false))
                .andExpect(jsonPath("$.week[3].bothAnswered").value(true));
        history(minji, "").andExpect(jsonPath("$.items[0].bothAnsweredOn").value(TODAY.toString()));
    }

    @Test
    void 이번_주_동그라미는_월에서_일_사이_둘_다_답한_날만_채운다() throws Exception {
        bothAnswer(assign(VALUES_Q, 1, MONDAY.minusDays(1)), MONDAY.minusDays(1)); // 지난주 일요일
        bothAnswer(assign(MEMORY_Q, 2, MONDAY), MONDAY);
        bothAnswer(assign(DAILY_Q, 3, MONDAY.plusDays(2)), MONDAY.plusDays(2));

        streak(junho)
                .andExpect(jsonPath("$.week[0].bothAnswered").value(true))
                .andExpect(jsonPath("$.week[1].bothAnswered").value(false))
                .andExpect(jsonPath("$.week[2].bothAnswered").value(true))
                .andExpect(jsonPath("$.week[3].bothAnswered").value(false))
                .andExpect(jsonPath("$.week[6].bothAnswered").value(false))
                .andExpect(jsonPath("$.streakDays").value(1));
    }

    @Test
    void 커플이_아니면_NOT_COUPLED() throws Exception {
        User single = newUser("혼자", Gender.FEMALE);

        streak(single).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
        history(single, "").andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    // ---------- 도우미 ----------

    private void setNow(LocalDateTime seoulTime) {
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(seoulTime.atZone(SEOUL).toInstant());
    }

    private User newUser(String nickname, Gender gender) {
        User user = User.ofSocial(Provider.KAKAO, "history-test-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, gender);
        return userRepository.save(user);
    }

    private CoupleQuestion assign(long questionId, int no, LocalDate date) {
        return coupleQuestionRepository.save(CoupleQuestion.of(
                couple, questionRepository.findById(questionId).orElseThrow(), no, date));
    }

    /** 계산만 보는 테스트라 답은 API를 거치지 않고 그날 낮 시각으로 바로 저장한다 */
    private void answer(User user, CoupleQuestion target, LocalDate day) {
        answerRepository.save(Answer.of(target, user, "답", null, day.atTime(12, 0)));
    }

    private void bothAnswer(CoupleQuestion target, LocalDate day) {
        answer(minji, target, day);
        answer(junho, target, day);
    }

    private ResultActions history(User user, String query) throws Exception {
        return mockMvc.perform(get("/api/qna/history" + query).header("Authorization", bearer(user)));
    }

    private ResultActions streak(User user) throws Exception {
        return mockMvc.perform(get("/api/qna/streak").header("Authorization", bearer(user)));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
