package com.dool.domain.mypage;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.entity.PetSpecies;
import com.dool.domain.pet.repository.PetRepository;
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
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 마이페이지 요약 및 프로필 수정 API 테스트 (DL-84) */
@SpringBootTest
@Transactional
class MypageProfileApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 27, 0, 20);

    @MockitoBean
    private Clock clock;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private PetRepository petRepository;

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
        given(clock.instant()).willReturn(NOW.atZone(SEOUL).toInstant());
        given(clock.getZone()).willReturn(SEOUL);

        minji = newUser("민지", Gender.FEMALE);
        junho = newUser("준호", Gender.MALE);
        minji.changeStartDate(LocalDate.of(2025, 11, 1));
        userRepository.flush();
        couple = coupleRepository.save(Couple.connect(minji, junho, NOW.minusDays(50)));
        couple.addCoins(1240);
        coupleRepository.flush();

        Pet pet = Pet.egg(couple, PetSpecies.HAM, NOW.minusDays(40));
        pet.addExp(100); // Lv.2 도달
        pet.rename("햄찌");
        petRepository.save(pet);
    }

    @Test
    void 마이페이지_요약_조회_성공() throws Exception {
        Question q1 = questionRepository.save(Question.of(9001L, QuestionCategory.MEMORY, QuestionType.TEXT, "첫인상은?"));
        CoupleQuestion cq2025 = coupleQuestionRepository.save(
                CoupleQuestion.of(couple, q1, 1, LocalDate.of(2025, 12, 25)));
        answerRepository.save(Answer.of(cq2025, minji, "다정했어", null, NOW.minusYears(1)));
        answerRepository.save(Answer.of(cq2025, junho, "귀여웠어", null, NOW.minusYears(1)));

        Question q2 = questionRepository.save(Question.of(9002L, QuestionCategory.DAILY, QuestionType.TEXT, "오늘 기분은?"));
        CoupleQuestion cq2026 = coupleQuestionRepository.save(
                CoupleQuestion.of(couple, q2, 2, LocalDate.of(2026, 4, 12)));
        answerRepository.save(Answer.of(cq2026, minji, "행복해", null, NOW.minusMonths(2)));

        mockMvc.perform(get("/api/mypage")
                        .header("Authorization", bearer(minji)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.me.nickname").value("민지"))
                .andExpect(jsonPath("$.me.email").value(minji.getEmail()))
                .andExpect(jsonPath("$.partner.nickname").value("준호"))
                .andExpect(jsonPath("$.couple.startedOn").value("2025-11-01"))
                .andExpect(jsonPath("$.couple.coins").value(1240))
                .andExpect(jsonPath("$.subscription.plan").value("FREE"))
                .andExpect(jsonPath("$.subscription.isPro").value(false))
                .andExpect(jsonPath("$.librarySummary.qnaBookCount").value(2))
                .andExpect(jsonPath("$.librarySummary.completedQnaCount").value(1))
                .andExpect(jsonPath("$.librarySummary.currentYear").value(2026))
                .andExpect(jsonPath("$.librarySummary.petKind").value("HAM"))
                .andExpect(jsonPath("$.librarySummary.petName").value("햄찌"))
                .andExpect(jsonPath("$.librarySummary.petLevel").value(2))
                .andExpect(jsonPath("$.librarySummary.petReachedStages").value(2))
                .andExpect(jsonPath("$.librarySummary.petTotalStages").value(5));
    }

    @Test
    void 커플_미연결_회원이_마이페이지_조회하면_404() throws Exception {
        User solo = newUser("솔로", Gender.FEMALE);

        mockMvc.perform(get("/api/mypage")
                        .header("Authorization", bearer(solo)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    @Test
    void 내_애칭_수정_성공_및_상대방_조회에도_즉시_반영() throws Exception {
        mockMvc.perform(patch("/api/mypage/profile")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nickname": "  민지짱  "}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nickname").value("민지짱"));

        // 상대방(준호)이 마이페이지 조회 시 연인 애칭도 '민지짱'으로 보인다
        mockMvc.perform(get("/api/mypage")
                        .header("Authorization", bearer(junho)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.partner.nickname").value("민지짱"));
    }

    @Test
    void 애칭이_공백이거나_8자를_초과하면_400() throws Exception {
        mockMvc.perform(patch("/api/mypage/profile")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nickname": "   "}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        mockMvc.perform(patch("/api/mypage/profile")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nickname": "아홉글자닉네임임다"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    private User newUser(String nickname, Gender gender) {
        int n = SEQ.incrementAndGet();
        User u = User.ofEmail("mypage_prof_" + n + "@dool.app", "encoded");
        u.agreeTerms(false, NOW.minusDays(60));
        u.updateCharacter(nickname, gender);
        return userRepository.save(u);
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
