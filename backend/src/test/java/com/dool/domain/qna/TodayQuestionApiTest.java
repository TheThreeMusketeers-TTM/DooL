package com.dool.domain.qna;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Question;
import com.dool.domain.qna.entity.QuestionCategory;
import com.dool.domain.qna.entity.QuestionType;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.domain.qna.repository.QuestionRepository;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 오늘의 질문 배정·조회 API (DL-43) */
@SpringBootTest
@Transactional
class TodayQuestionApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDate DAY1 = LocalDate.of(2026, 12, 21);

    /** 날짜가 바뀌는 걸 확인하려고 지금 시각을 테스트가 정한다 */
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
        setNow(DAY1.atTime(9, 0));
        minji = newUser("민지", Gender.FEMALE);
        junho = newUser("준호", Gender.MALE);
        couple = coupleRepository.save(Couple.connect(minji, junho, DAY1.atTime(8, 0)));
    }

    // ---------- 배정 ----------

    @Test
    void 처음_열면_1번_질문이_배정되고_번호는_1이다() throws Exception {
        Question first = questionRepository.findById(1L).orElseThrow();

        ResultActions result = today(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.coupleQuestionId").isNumber())
                .andExpect(jsonPath("$.no").value(1))
                .andExpect(jsonPath("$.date").value("2026-12-21"))
                .andExpect(jsonPath("$.category").value(first.getCategory().name()))
                .andExpect(jsonPath("$.type").value(first.getType().name()))
                .andExpect(jsonPath("$.content").value(first.getContent()));

        assertThat(questionIdOf(result)).isEqualTo(1L);
        assertThat(coupleQuestionRepository.findByCoupleIdAndDate(couple.getId(), DAY1)).isPresent();
    }

    @Test
    void 같은_날에는_두_사람이_몇_번_열어도_같은_질문이다() throws Exception {
        long first = questionIdOf(today(minji));
        long again = questionIdOf(today(minji));
        long partner = questionIdOf(today(junho));

        assertThat(again).isEqualTo(first);
        assertThat(partner).isEqualTo(first);
        assertThat(coupleQuestionRepository.count()).isEqualTo(1);
    }

    @Test
    void 다음_날_열면_다음_번호_질문이_배정되고_번호가_하나_오른다() throws Exception {
        today(minji);

        setNow(DAY1.plusDays(1).atTime(9, 0));
        ResultActions next = today(junho)
                .andExpect(jsonPath("$.no").value(2))
                .andExpect(jsonPath("$.date").value("2026-12-22"));

        assertThat(questionIdOf(next)).isEqualTo(2L);
    }

    @Test
    void 질문은_한국_시간_0시에_바뀐다() throws Exception {
        setNow(DAY1.atTime(23, 59, 59));
        assertThat(questionIdOf(today(minji))).isEqualTo(1L);

        setNow(DAY1.plusDays(1).atStartOfDay());
        ResultActions atMidnight = today(minji)
                .andExpect(jsonPath("$.no").value(2))
                .andExpect(jsonPath("$.date").value("2026-12-22"));

        assertThat(questionIdOf(atMidnight)).isEqualTo(2L);
    }

    @Test
    void 며칠을_건너뛰어도_번호와_질문은_받은_순서대로다() throws Exception {
        today(minji).andExpect(jsonPath("$.no").value(1));

        setNow(DAY1.plusDays(5).atTime(9, 0));
        ResultActions result = today(minji)
                .andExpect(jsonPath("$.no").value(2))
                .andExpect(jsonPath("$.date").value("2026-12-26"));

        assertThat(questionIdOf(result)).isEqualTo(2L);
    }

    @Test
    void n일째는_n번_질문이고_다_받으면_NO_QUESTION_LEFT() throws Exception {
        int total = (int) questionRepository.count();
        for (int n = 1; n <= total; n++) {
            setNow(DAY1.plusDays(n - 1).atTime(9, 0));
            ResultActions result = today(minji).andExpect(jsonPath("$.no").value(n));
            assertThat(questionIdOf(result)).isEqualTo(n);
        }

        setNow(DAY1.plusDays(total).atTime(9, 0));
        today(minji)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NO_QUESTION_LEFT"));
    }

    @Test
    void 다_받은_뒤_질문이_추가되면_다음_날_이어서_받는다() throws Exception {
        int total = (int) questionRepository.count();
        for (int n = 1; n <= total; n++) {
            setNow(DAY1.plusDays(n - 1).atTime(9, 0));
            today(minji);
        }
        long newId = total + 1;
        questionRepository.save(Question.of(newId, QuestionCategory.DAILY, QuestionType.TEXT, "새로 넣은 질문"));

        setNow(DAY1.plusDays(total).atTime(9, 0));
        ResultActions result = today(minji)
                .andExpect(jsonPath("$.no").value(total + 1))
                .andExpect(jsonPath("$.content").value("새로 넣은 질문"));

        assertThat(questionIdOf(result)).isEqualTo(newId);
    }

    @Test
    void 다른_커플은_따로_1번부터_받는다() throws Exception {
        today(minji);
        setNow(DAY1.plusDays(1).atTime(9, 0));
        today(minji).andExpect(jsonPath("$.no").value(2));

        User a = newUser("가", Gender.FEMALE);
        User b = newUser("나", Gender.MALE);
        coupleRepository.save(Couple.connect(a, b, DAY1.atTime(8, 0)));

        ResultActions other = today(a).andExpect(jsonPath("$.no").value(1));
        assertThat(questionIdOf(other)).isEqualTo(1L);
    }

    // ---------- 답 상태 ----------

    @Test
    void 아무도_안_답했으면_둘_다_false다() throws Exception {
        today(minji)
                .andExpect(jsonPath("$.me.userId").value(minji.getId()))
                .andExpect(jsonPath("$.me.nickname").value("민지"))
                .andExpect(jsonPath("$.me.answered").value(false))
                .andExpect(jsonPath("$.partner.userId").value(junho.getId()))
                .andExpect(jsonPath("$.partner.nickname").value("준호"))
                .andExpect(jsonPath("$.partner.answered").value(false));
    }

    @Test
    void 상대만_답했으면_상대만_true고_답_내용은_주지_않는다() throws Exception {
        today(minji);
        CoupleQuestion cq = coupleQuestionRepository.findByCoupleIdAndDate(couple.getId(), DAY1).orElseThrow();
        answerRepository.save(Answer.of(cq, junho, "연락 잘하기", null, DAY1.atTime(10, 0)));

        today(minji)
                .andExpect(jsonPath("$.me.answered").value(false))
                .andExpect(jsonPath("$.partner.answered").value(true))
                .andExpect(jsonPath("$.partner.content").doesNotExist());

        today(junho)
                .andExpect(jsonPath("$.me.userId").value(junho.getId()))
                .andExpect(jsonPath("$.me.answered").value(true))
                .andExpect(jsonPath("$.partner.answered").value(false));
    }

    @Test
    void 어제_답한_건_오늘_상태에_들어가지_않는다() throws Exception {
        today(minji);
        CoupleQuestion yesterday = coupleQuestionRepository.findByCoupleIdAndDate(couple.getId(), DAY1)
                .orElseThrow();
        answerRepository.save(Answer.of(yesterday, minji, "어제 답", null, DAY1.atTime(10, 0)));

        setNow(DAY1.plusDays(1).atTime(9, 0));
        today(minji).andExpect(jsonPath("$.me.answered").value(false));
    }

    // ---------- 오류 ----------

    @Test
    void 커플이_아니면_NOT_COUPLED() throws Exception {
        User single = newUser("혼자", Gender.FEMALE);

        today(single)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    @Test
    void 토큰이_없으면_401() throws Exception {
        mockMvc.perform(get("/api/qna/today")).andExpect(status().isUnauthorized());
    }

    // ---------- 도우미 ----------

    private void setNow(LocalDateTime seoulTime) {
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(seoulTime.atZone(SEOUL).toInstant());
    }

    private User newUser(String nickname, Gender gender) {
        User user = User.ofSocial(Provider.KAKAO, "today-question-test-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, gender);
        return userRepository.save(user);
    }

    private ResultActions today(User user) throws Exception {
        return mockMvc.perform(get("/api/qna/today").header("Authorization", bearer(user)));
    }

    /** 응답의 커플 질문으로 실제 질문 번호를 찾는다 (응답에는 질문 id를 싣지 않는다) */
    private long questionIdOf(ResultActions result) throws Exception {
        String body = result.andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        long coupleQuestionId = ((Number) JsonPath.read(body, "$.coupleQuestionId")).longValue();
        return coupleQuestionRepository.findById(coupleQuestionId).orElseThrow().getQuestion().getId();
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
