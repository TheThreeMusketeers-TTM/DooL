package com.dool.domain.mypage;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import com.dool.domain.qna.entity.Reply;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.domain.qna.repository.QuestionRepository;
import com.dool.domain.qna.repository.ReplyRepository;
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
import org.springframework.http.MediaType;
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
    private ReplyRepository replyRepository;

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
                .andExpect(jsonPath("$[0].availableMonths[0]").value(4))
                .andExpect(jsonPath("$[0].availableMonths[1]").value(8))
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

    @Test
    void 특정_연도_책_열람_월별_필터_및_댓글_자물쇠_규칙_검증() throws Exception {
        Question q1 = questionRepository.save(Question.of(9104L, QuestionCategory.MEMORY, QuestionType.TEXT, "함께 가고 싶은 여행지는?"));
        CoupleQuestion cqApr = coupleQuestionRepository.save(
                CoupleQuestion.of(couple, q1, 10, LocalDate.of(2026, 4, 5)));
        Answer minjiAns = answerRepository.save(Answer.of(cqApr, minji, "제주도!", null, NOW.minusMonths(8)));
        Answer junhoAns = answerRepository.save(Answer.of(cqApr, junho, "강릉 바다!", null, NOW.minusMonths(8).plusHours(1)));
        replyRepository.save(Reply.of(junhoAns, minji, "강릉도 너무 좋지 ㅎㅎ", NOW.minusMonths(8).plusHours(2)));
        replyRepository.save(Reply.of(minjiAns, junho, "제주도는 가을에 가자!", NOW.minusMonths(8).plusHours(3)));

        // 8월 문답은 상대방(준호)만 답하고 나(민지)는 아직 미답변 → 자물쇠 규칙으로 상대 답 비공개
        Question q2 = questionRepository.save(Question.of(9105L, QuestionCategory.DAILY, QuestionType.TEXT, "오늘 저녁 메뉴는?"));
        CoupleQuestion cqAug = coupleQuestionRepository.save(
                CoupleQuestion.of(couple, q2, 11, LocalDate.of(2026, 8, 20)));
        answerRepository.save(Answer.of(cqAug, junho, "김치찌개", null, NOW.minusMonths(4)));

        // 전체 조회 (오름차순: 4월 Q.10 → 8월 Q.11)
        mockMvc.perform(get("/api/mypage/qna-books/2026")
                        .header("Authorization", bearer(minji)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.year").value(2026))
                .andExpect(jsonPath("$.entries.length()").value(2))
                .andExpect(jsonPath("$.entries[0].no").value(10))
                .andExpect(jsonPath("$.entries[0].bothAnswered").value(true))
                .andExpect(jsonPath("$.entries[0].myAnswer.content").value("제주도!"))
                .andExpect(jsonPath("$.entries[0].partnerAnswer.content").value("강릉 바다!"))
                .andExpect(jsonPath("$.entries[0].replies.length()").value(2))
                .andExpect(jsonPath("$.entries[0].replies[0].content").value("강릉도 너무 좋지 ㅎㅎ"))
                .andExpect(jsonPath("$.entries[0].replies[0].mine").value(true))
                .andExpect(jsonPath("$.entries[1].no").value(11))
                .andExpect(jsonPath("$.entries[1].bothAnswered").value(false))
                .andExpect(jsonPath("$.entries[1].partnerAnswered").value(true))
                .andExpect(jsonPath("$.entries[1].partnerAnswer").doesNotExist());

        // 4월만 월별 필터 조회
        mockMvc.perform(get("/api/mypage/qna-books/2026")
                        .param("month", "4")
                        .header("Authorization", bearer(minji)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.selectedMonth").value(4))
                .andExpect(jsonPath("$.entries.length()").value(1))
                .andExpect(jsonPath("$.entries[0].no").value(10));

        // 없는 연도는 404, 잘못된 월은 400
        mockMvc.perform(get("/api/mypage/qna-books/2020")
                        .header("Authorization", bearer(minji)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("QNA_BOOK_NOT_FOUND"));

        mockMvc.perform(get("/api/mypage/qna-books/2026")
                        .param("month", "13")
                        .header("Authorization", bearer(minji)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 책_표지_꾸미기_저장_수정_및_검증_실패_처리() throws Exception {
        String validImage = "/files/images/2026/12/11111111-1111-1111-1111-111111111111.jpg";

        // 신규 표지 저장
        mockMvc.perform(put("/api/mypage/qna-books/2026/cover")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "민지♥준호 2026",
                                  "subtitle": "우리가 함께 기록한 두 번째 해",
                                  "paletteKey": "sage",
                                  "stickerKey": "clover",
                                  "coverPhotoUrl": "%s"
                                }
                                """.formatted(validImage)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.year").value(2026))
                .andExpect(jsonPath("$.title").value("민지♥준호 2026"))
                .andExpect(jsonPath("$.subtitle").value("우리가 함께 기록한 두 번째 해"))
                .andExpect(jsonPath("$.paletteKey").value("sage"))
                .andExpect(jsonPath("$.stickerKey").value("clover"))
                .andExpect(jsonPath("$.coverPhotoUrl").value(validImage));

        // 상대방(준호)이 수정하면 같은 책 표지가 갱신된다 (스티커·사진 제거)
        mockMvc.perform(put("/api/mypage/qna-books/2026/cover")
                        .header("Authorization", bearer(junho))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "2026 추억집",
                                  "subtitle": "",
                                  "paletteKey": "butter",
                                  "stickerKey": null,
                                  "coverPhotoUrl": null
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("2026 추억집"))
                .andExpect(jsonPath("$.paletteKey").value("butter"))
                .andExpect(jsonPath("$.stickerKey").doesNotExist())
                .andExpect(jsonPath("$.coverPhotoUrl").doesNotExist());

        // 허용되지 않은 팔레트 → 400 INVALID_INPUT
        mockMvc.perform(put("/api/mypage/qna-books/2026/cover")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"paletteKey": "neon-rainbow"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        // 외부 URL 사진 → 400 INVALID_IMAGE_URL
        mockMvc.perform(put("/api/mypage/qna-books/2026/cover")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"paletteKey": "lavender", "coverPhotoUrl": "https://evil.example.com/a.jpg"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_IMAGE_URL"));

        // 미래 연도 → 400 INVALID_INPUT
        mockMvc.perform(put("/api/mypage/qna-books/2099/cover")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"paletteKey": "lavender"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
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
