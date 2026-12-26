package com.dool.domain.mypage;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.mypage.entity.QnaBookCover;
import com.dool.domain.mypage.repository.QnaBookCoverRepository;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Question;
import com.dool.domain.qna.entity.QuestionCategory;
import com.dool.domain.qna.entity.QuestionType;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.domain.qna.repository.QuestionRepository;
import com.dool.domain.user.entity.Gender;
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
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 1년 서재(1일 1문답 책장 · 책 열람 · 표지 꾸미기) API 테스트 (DL-84) */
@SpringBootTest
@Transactional
class MypageQnaBookApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 27, 0, 25);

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
    private QnaBookCoverRepository qnaBookCoverRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        given(clock.instant()).willReturn(NOW.atZone(SEOUL).toInstant());
        given(clock.getZone()).willReturn(SEOUL);

        minji = newUser("민지", Gender.FEMALE);
        junho = newUser("준호", Gender.MALE);
        couple = coupleRepository.save(Couple.connect(minji, junho, NOW.minusYears(2)));
    }

    @Test
    void 연도별_1일1문답_책장_목록_조회_및_커스텀_표지_반영() throws Exception {
        Question q1 = questionRepository.save(Question.of(9101L, QuestionCategory.MEMORY, QuestionType.TEXT, "첫 데이트 장소는?"));
        CoupleQuestion cq2025 = coupleQuestionRepository.save(
                CoupleQuestion.of(couple, q1, 1, LocalDate.of(2025, 11, 15)));
        answerRepository.save(Answer.of(cq2025, minji, "한강 공원!", null, NOW.minusYears(1)));
        answerRepository.save(Answer.of(cq2025, junho, "라면 맛있었지", null, NOW.minusYears(1)));

        Question q2 = questionRepository.save(Question.of(9102L, QuestionCategory.PHOTO, QuestionType.PHOTO, "오늘의 하늘을 찍어 주세요"));
        CoupleQuestion cq2026a = coupleQuestionRepository.save(
                CoupleQuestion.of(couple, q2, 2, LocalDate.of(2026, 4, 12)));
        answerRepository.save(Answer.of(cq2026a, minji, null, "/files/images/2026/04/11111111-1111-1111-1111-111111111111.jpg", NOW.minusMonths(8)));
        answerRepository.save(Answer.of(cq2026a, junho, null, "/files/images/2026/04/22222222-2222-2222-2222-222222222222.jpg", NOW.minusMonths(8)));

        Question q3 = questionRepository.save(Question.of(9103L, QuestionCategory.DAILY, QuestionType.TEXT, "요즘 빠진 노래는?"));
        CoupleQuestion cq2026b = coupleQuestionRepository.save(
                CoupleQuestion.of(couple, q3, 3, LocalDate.of(2026, 8, 3)));
        answerRepository.save(Answer.of(cq2026b, minji, "데이식스", null, NOW.minusMonths(4)));

        qnaBookCoverRepository.save(QnaBookCover.of(
                couple, 2025, "우리의 첫 해", "설렘 가득했던 2025", "rose", "heart", null, NOW));

        mockMvc.perform(get("/api/mypage/qna-books")
                        .header("Authorization", bearer(minji)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].year").value(2026))
                .andExpect(jsonPath("$[0].status").value("ACTIVE"))
                .andExpect(jsonPath("$[0].completedCount").value(1))
                .andExpect(jsonPath("$[0].availableMonths[0]").value(8))
                .andExpect(jsonPath("$[0].availableMonths[1]").value(4))
                .andExpect(jsonPath("$[0].previewEntries.length()").value(2))
                .andExpect(jsonPath("$[1].year").value(2025))
                .andExpect(jsonPath("$[1].status").value("ARCHIVED"))
                .andExpect(jsonPath("$[1].title").value("우리의 첫 해"))
                .andExpect(jsonPath("$[1].paletteKey").value("rose"))
                .andExpect(jsonPath("$[1].stickerKey").value("heart"))
                .andExpect(jsonPath("$[1].completedCount").value(1));
    }

    @Test
    void 기록이_없는_신규_커플은_빈_책장_목록을_반환한다() throws Exception {
        mockMvc.perform(get("/api/mypage/qna-books")
                        .header("Authorization", bearer(minji)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    private User newUser(String nickname, Gender gender) {
        int n = SEQ.incrementAndGet();
        User u = User.ofEmail("mypage_book_" + n + "@dool.app", "encoded");
        u.agreeTerms(false, NOW.minusYears(3));
        u.updateCharacter(nickname, gender);
        return userRepository.save(u);
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
