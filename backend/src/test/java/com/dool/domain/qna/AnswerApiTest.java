package com.dool.domain.qna;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.event.AnswerWrittenEvent;
import com.dool.domain.qna.event.BothAnsweredEvent;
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
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 답 작성·수정·조회 API (DL-44) */
@SpringBootTest
@Transactional
@RecordApplicationEvents
class AnswerApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDate DAY1 = LocalDate.of(2026, 12, 21);
    private static final long TEXT_QUESTION_ID = 1L;
    private static final long PHOTO_QUESTION_ID = 16L;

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

    @Autowired
    private ApplicationEvents events;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;
    private long textQuestion;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        setNow(DAY1.atTime(9, 0));
        minji = newUser("민지", Gender.FEMALE);
        junho = newUser("준호", Gender.MALE);
        couple = coupleRepository.save(Couple.connect(minji, junho, DAY1.atTime(8, 0)));
        textQuestion = assign(couple, TEXT_QUESTION_ID, 1, DAY1);
    }

    // ---------- 쓰기 ----------

    @Test
    void 글_답을_쓰면_201과_내_답이_나온다() throws Exception {
        setNow(DAY1.atTime(10, 0));

        write(minji, textQuestion, text("서로 거짓말하지 않기"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.coupleQuestionId").value(textQuestion))
                .andExpect(jsonPath("$.no").value(1))
                .andExpect(jsonPath("$.type").value("TEXT"))
                .andExpect(jsonPath("$.bothAnswered").value(false))
                .andExpect(jsonPath("$.me.userId").value(minji.getId()))
                .andExpect(jsonPath("$.me.answered").value(true))
                .andExpect(jsonPath("$.me.answer.content").value("서로 거짓말하지 않기"))
                .andExpect(jsonPath("$.me.answer.photoUrl").doesNotExist())
                .andExpect(jsonPath("$.me.answer.createdAt").value("2026-12-21T10:00:00"))
                .andExpect(jsonPath("$.me.answer.edited").value(false))
                .andExpect(jsonPath("$.partner.answered").value(false))
                .andExpect(jsonPath("$.partner.answer").doesNotExist());
    }

    @Test
    void 글은_500자까지_되고_501자는_INVALID_INPUT() throws Exception {
        write(minji, textQuestion, text("가".repeat(501)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        write(minji, textQuestion, text("가".repeat(500))).andExpect(status().isCreated());
    }

    @Test
    void 빈_답은_INVALID_INPUT() throws Exception {
        write(minji, textQuestion, text("   "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        write(minji, textQuestion, "{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 글_질문에_사진_주소를_보내면_INVALID_INPUT() throws Exception {
        write(minji, textQuestion, photo(photoUrl()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 사진_질문은_사진_주소로_답하고_글만_보내면_INVALID_INPUT() throws Exception {
        long photoQuestion = replaceWithPhotoQuestion();

        write(minji, photoQuestion, text("글로 답하기"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        String url = photoUrl();
        write(minji, photoQuestion, photo(url))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("PHOTO"))
                .andExpect(jsonPath("$.me.answer.photoUrl").value(url))
                .andExpect(jsonPath("$.me.answer.content").doesNotExist());
    }

    @Test
    void 업로드한_사진_주소가_아니면_쓸_때도_고칠_때도_INVALID_IMAGE_URL() throws Exception {
        long photoQuestion = replaceWithPhotoQuestion();
        String uuid = UUID.randomUUID().toString();
        String[] bad = {
                "https://example.com/sky.jpg",
                "https://example.com/files/images/2026/12/" + uuid + ".jpg",
                "/files/videos/2026/12/" + uuid + ".mp4",
                "/files/images/../videos/2026/12/" + uuid + ".jpg",
                "/files/images/2026/12/sky.jpg",
        };
        for (String url : bad) {
            write(minji, photoQuestion, photo(url))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("INVALID_IMAGE_URL"));
        }
        assertThat(answerRepository.findByCoupleQuestionId(photoQuestion)).isEmpty();

        String saved = photoUrl();
        write(minji, photoQuestion, photo(saved)).andExpect(status().isCreated());
        long answerId = answerRepository.findByCoupleQuestionId(photoQuestion).get(0).getId();
        edit(minji, answerId, photo("https://example.com/sky.jpg"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_IMAGE_URL"));
        assertThat(answerRepository.findById(answerId).orElseThrow().getPhotoUrl()).isEqualTo(saved);

        String changed = photoUrl();
        edit(minji, answerId, photo(changed))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.me.answer.photoUrl").value(changed));
    }

    @Test
    void 이미_답했으면_ALREADY_ANSWERED() throws Exception {
        write(minji, textQuestion, text("첫 번째")).andExpect(status().isCreated());

        write(minji, textQuestion, text("두 번째"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_ANSWERED"));
        assertThat(answerRepository.findByCoupleQuestionId(textQuestion)).hasSize(1);
    }

    @Test
    void 남아_있는_지난_질문에도_답할_수_있다() throws Exception {
        setNow(DAY1.plusDays(3).atTime(20, 0));

        write(minji, textQuestion, text("늦었지만 답해요"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.date").value("2026-12-21"))
                .andExpect(jsonPath("$.me.answer.createdAt").value("2026-12-24T20:00:00"));
    }

    // ---------- 상대 답 공개 ----------

    @Test
    void 상대만_답했으면_상대가_답한_것만_알고_내용은_못_본다() throws Exception {
        write(junho, textQuestion, text("연락 잘하기")).andExpect(status().isCreated());

        question(minji, textQuestion)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bothAnswered").value(false))
                .andExpect(jsonPath("$.me.answered").value(false))
                .andExpect(jsonPath("$.me.answer").doesNotExist())
                .andExpect(jsonPath("$.partner.userId").value(junho.getId()))
                .andExpect(jsonPath("$.partner.answered").value(true))
                .andExpect(jsonPath("$.partner.answer").doesNotExist());
    }

    @Test
    void 둘_다_답하면_상대_답_내용이_보인다() throws Exception {
        write(junho, textQuestion, text("연락 잘하기")).andExpect(status().isCreated());

        write(minji, textQuestion, text("거짓말하지 않기"))
                .andExpect(jsonPath("$.bothAnswered").value(true))
                .andExpect(jsonPath("$.partner.answer.content").value("연락 잘하기"));

        question(junho, textQuestion)
                .andExpect(jsonPath("$.bothAnswered").value(true))
                .andExpect(jsonPath("$.me.answer.content").value("연락 잘하기"))
                .andExpect(jsonPath("$.partner.answer.content").value("거짓말하지 않기"));
    }

    @Test
    void 둘_다_답하면_다음_날_오늘의_질문이_다음_질문으로_넘어간다() throws Exception {
        mockMvc.perform(get("/api/qna/today").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.coupleQuestionId").value(textQuestion));
        write(minji, textQuestion, text("내 답")).andExpect(status().isCreated());
        write(junho, textQuestion, text("상대 답")).andExpect(status().isCreated());

        setNow(DAY1.plusDays(1).atTime(9, 0));
        mockMvc.perform(get("/api/qna/today").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.no").value(2))
                .andExpect(jsonPath("$.date").value("2026-12-22"));
    }

    @Test
    void 둘_다_답하면_미션_보상_코인이_들어오고_연속_일수가_오른다() throws Exception {
        int coins = coupleCoins();

        write(minji, textQuestion, text("내 답")).andExpect(status().isCreated());
        assertThat(coupleCoins()).isEqualTo(coins);
        write(junho, textQuestion, text("상대 답")).andExpect(status().isCreated());

        assertThat(coupleCoins()).isEqualTo(coins + 20);
        mockMvc.perform(get("/api/rewards/streak").header("Authorization", bearer(minji)))
                .andExpect(jsonPath("$.streak").value(1));
    }

    @Test
    void 다음_날_답해도_미션_보상_코인은_들어온다() throws Exception {
        int coins = coupleCoins();
        write(minji, textQuestion, text("내 답")).andExpect(status().isCreated());

        setNow(DAY1.plusDays(1).atTime(9, 0));
        write(junho, textQuestion, text("늦은 답")).andExpect(status().isCreated());

        assertThat(coupleCoins()).isEqualTo(coins + 20);
    }

    // ---------- 고치기 ----------

    @Test
    void 둘_다_답한_뒤에도_내_답을_고칠_수_있고_수정_시각이_남는다() throws Exception {
        long myAnswer = answerIdOf(write(minji, textQuestion, text("처음 답")));
        write(junho, textQuestion, text("상대 답")).andExpect(status().isCreated());

        setNow(DAY1.plusDays(2).atTime(15, 30));
        edit(minji, myAnswer, text("고친 답"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.me.answer.id").value(myAnswer))
                .andExpect(jsonPath("$.me.answer.content").value("고친 답"))
                .andExpect(jsonPath("$.me.answer.createdAt").value("2026-12-21T09:00:00"))
                .andExpect(jsonPath("$.me.answer.updatedAt").value("2026-12-23T15:30:00"))
                .andExpect(jsonPath("$.me.answer.edited").value(true))
                .andExpect(jsonPath("$.partner.answer.edited").value(false));

        question(junho, textQuestion)
                .andExpect(jsonPath("$.partner.answer.content").value("고친 답"))
                .andExpect(jsonPath("$.partner.answer.edited").value(true));
    }

    @Test
    void 고칠_때도_500자를_넘으면_INVALID_INPUT() throws Exception {
        long myAnswer = answerIdOf(write(minji, textQuestion, text("처음 답")));

        edit(minji, myAnswer, text("가".repeat(501)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        assertThat(answerRepository.findById(myAnswer).orElseThrow().getContent()).isEqualTo("처음 답");
    }

    @Test
    void 상대_답은_고칠_수_없다() throws Exception {
        long partnerAnswer = answerIdOf(write(junho, textQuestion, text("상대 답")));

        edit(minji, partnerAnswer, text("내가 바꿈"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_MY_ANSWER"));
        assertThat(answerRepository.findById(partnerAnswer).orElseThrow().getContent()).isEqualTo("상대 답");
    }

    // ---------- 이벤트 (A의 알림·펫 경험치용) ----------

    @Test
    void 첫_답이면_AnswerWrittenEvent만_나간다() throws Exception {
        write(minji, textQuestion, text("내 답")).andExpect(status().isCreated());

        assertThat(events.stream(AnswerWrittenEvent.class))
                .containsExactly(new AnswerWrittenEvent(couple.getId(), textQuestion, minji.getId(), junho.getId()));
        assertThat(events.stream(BothAnsweredEvent.class)).isEmpty();
    }

    @Test
    void 두_번째_사람이_답하면_BothAnsweredEvent가_한_번_나가고_날짜는_늦게_답한_날이다() throws Exception {
        write(minji, textQuestion, text("내 답")).andExpect(status().isCreated());
        setNow(DAY1.plusDays(2).atTime(21, 0));
        write(junho, textQuestion, text("늦은 답")).andExpect(status().isCreated());

        assertThat(events.stream(AnswerWrittenEvent.class)).containsExactly(
                new AnswerWrittenEvent(couple.getId(), textQuestion, minji.getId(), junho.getId()),
                new AnswerWrittenEvent(couple.getId(), textQuestion, junho.getId(), minji.getId()));
        assertThat(events.stream(BothAnsweredEvent.class)).containsExactly(new BothAnsweredEvent(
                couple.getId(), textQuestion, minji.getId(), junho.getId(), LocalDate.of(2026, 12, 23)));
    }

    @Test
    void 답을_고치거나_거부된_답에는_이벤트가_나가지_않는다() throws Exception {
        long myAnswer = answerIdOf(write(minji, textQuestion, text("내 답")));
        write(junho, textQuestion, text("상대 답")).andExpect(status().isCreated());
        events.clear();

        edit(minji, myAnswer, text("고친 답")).andExpect(status().isOk());
        write(minji, textQuestion, text("또 쓰기")).andExpect(status().isConflict());
        write(minji, textQuestion, text("가".repeat(501))).andExpect(status().isBadRequest());

        assertThat(events.stream(AnswerWrittenEvent.class)).isEmpty();
        assertThat(events.stream(BothAnsweredEvent.class)).isEmpty();
    }

    private int coupleCoins() {
        return coupleRepository.findById(couple.getId()).orElseThrow().getCoins();
    }

    // ---------- 다른 커플 · 오류 ----------

    @Test
    void 다른_커플의_질문은_보거나_답할_수_없다() throws Exception {
        User a = newUser("가", Gender.FEMALE);
        User b = newUser("나", Gender.MALE);
        Couple other = coupleRepository.save(Couple.connect(a, b, DAY1.atTime(8, 0)));
        long othersQuestion = assign(other, TEXT_QUESTION_ID, 1, DAY1);

        question(minji, othersQuestion)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("COUPLE_QUESTION_NOT_FOUND"));
        write(minji, othersQuestion, text("끼어들기"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("COUPLE_QUESTION_NOT_FOUND"));
    }

    @Test
    void 다른_커플의_답은_ANSWER_NOT_FOUND() throws Exception {
        User a = newUser("가", Gender.FEMALE);
        User b = newUser("나", Gender.MALE);
        Couple other = coupleRepository.save(Couple.connect(a, b, DAY1.atTime(8, 0)));
        long othersAnswer = answerIdOf(write(a, assign(other, TEXT_QUESTION_ID, 1, DAY1), text("남의 답")));

        edit(minji, othersAnswer, text("바꿈"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ANSWER_NOT_FOUND"));
    }

    @Test
    void 커플이_아니면_NOT_COUPLED() throws Exception {
        User single = newUser("혼자", Gender.FEMALE);

        write(single, textQuestion, text("답"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    // ---------- 도우미 ----------

    private void setNow(LocalDateTime seoulTime) {
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(seoulTime.atZone(SEOUL).toInstant());
    }

    private User newUser(String nickname, Gender gender) {
        User user = User.ofSocial(Provider.KAKAO, "answer-test-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, gender);
        return userRepository.save(user);
    }

    private long assign(Couple target, long questionId, int no, LocalDate date) {
        return coupleQuestionRepository.save(CoupleQuestion.of(
                target, questionRepository.findById(questionId).orElseThrow(), no, date)).getId();
    }

    /** 사진 질문은 CSV 순서상 16번째라, 1번 질문 대신 사진 질문을 배정한다 */
    private long replaceWithPhotoQuestion() {
        coupleQuestionRepository.deleteById(textQuestion);
        coupleQuestionRepository.flush();
        return assign(couple, PHOTO_QUESTION_ID, 1, DAY1);
    }

    private static String text(String content) {
        return "{\"content\":\"" + content + "\"}";
    }

    /** 업로드 API가 돌려주는 모양의 사진 주소 */
    private static String photoUrl() {
        return "/files/images/2026/12/" + UUID.randomUUID() + ".jpg";
    }

    private static String photo(String url) {
        return "{\"photoUrl\":\"" + url + "\"}";
    }

    private ResultActions write(User user, long coupleQuestionId, String body) throws Exception {
        return mockMvc.perform(post("/api/qna/questions/" + coupleQuestionId + "/answers")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private ResultActions edit(User user, long answerId, String body) throws Exception {
        return mockMvc.perform(patch("/api/qna/answers/" + answerId)
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private ResultActions question(User user, long coupleQuestionId) throws Exception {
        return mockMvc.perform(get("/api/qna/questions/" + coupleQuestionId)
                .header("Authorization", bearer(user)));
    }

    private long answerIdOf(ResultActions result) throws Exception {
        String body = result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.me.answer.id")).longValue();
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
