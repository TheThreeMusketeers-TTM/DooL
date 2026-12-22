package com.dool.domain.qna;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Poke;
import com.dool.domain.qna.entity.PokeType;
import com.dool.domain.qna.event.PokeSentEvent;
import com.dool.domain.qna.event.ReplyWrittenEvent;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.domain.qna.repository.PokeRepository;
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
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 답글·콕 찌르기 API (DL-45) */
@SpringBootTest
@Transactional
@RecordApplicationEvents
class ReplyPokeApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDate DAY1 = LocalDate.of(2026, 12, 21);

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
    private PokeRepository pokeRepository;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private ApplicationEvents events;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;
    private CoupleQuestion question;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        setNow(DAY1.atTime(9, 0));
        minji = newUser("민지", Gender.FEMALE);
        junho = newUser("준호", Gender.MALE);
        couple = coupleRepository.save(Couple.connect(minji, junho, DAY1.atTime(8, 0)));
        question = assign(couple, 1);
    }

    // ---------- 답글 ----------

    @Test
    void 둘_다_답하면_상대_답에_답글을_달_수_있다() throws Exception {
        answer(minji, question);
        Answer junhoAnswer = answer(junho, question);
        setNow(DAY1.atTime(11, 0));

        writeReply(minji, junhoAnswer.getId(), reply("나도 노력할게"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.answerId").value(junhoAnswer.getId()))
                .andExpect(jsonPath("$.userId").value(minji.getId()))
                .andExpect(jsonPath("$.content").value("나도 노력할게"))
                .andExpect(jsonPath("$.createdAt").value("2026-12-21T11:00:00"));

        assertThat(events.stream(ReplyWrittenEvent.class)).singleElement().satisfies(e -> {
            assertThat(e.coupleId()).isEqualTo(couple.getId());
            assertThat(e.coupleQuestionId()).isEqualTo(question.getId());
            assertThat(e.answerId()).isEqualTo(junhoAnswer.getId());
            assertThat(e.writerUserId()).isEqualTo(minji.getId());
            assertThat(e.receiverUserId()).isEqualTo(junho.getId());
        });
    }

    @Test
    void 답_주인도_자기_답_아래에_이어서_달_수_있고_단_순서대로_보인다() throws Exception {
        answer(minji, question);
        Answer junhoAnswer = answer(junho, question);

        setNow(DAY1.atTime(11, 0));
        writeReply(minji, junhoAnswer.getId(), reply("나도 노력할게")).andExpect(status().isCreated());
        setNow(DAY1.atTime(11, 5));
        writeReply(junho, junhoAnswer.getId(), reply("고마워")).andExpect(status().isCreated());

        replies(minji, junhoAnswer.getId())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].userId").value(minji.getId()))
                .andExpect(jsonPath("$[0].content").value("나도 노력할게"))
                .andExpect(jsonPath("$[1].userId").value(junho.getId()))
                .andExpect(jsonPath("$[1].content").value("고마워"));
        replies(junho, junhoAnswer.getId()).andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void 둘_다_답하기_전에는_답글을_달_수_없다() throws Exception {
        Answer minjiAnswer = answer(minji, question);

        writeReply(minji, minjiAnswer.getId(), reply("혼자 달기"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REPLY_BEFORE_BOTH_ANSWERED"));
        writeReply(junho, minjiAnswer.getId(), reply("먼저 보기"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REPLY_BEFORE_BOTH_ANSWERED"));
        assertThat(events.stream(ReplyWrittenEvent.class)).isEmpty();
    }

    @Test
    void 답글은_120자까지_되고_121자나_빈_글은_INVALID_INPUT() throws Exception {
        answer(minji, question);
        Answer junhoAnswer = answer(junho, question);

        writeReply(minji, junhoAnswer.getId(), reply("가".repeat(121)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        writeReply(minji, junhoAnswer.getId(), reply("   "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        writeReply(minji, junhoAnswer.getId(), reply("가".repeat(120))).andExpect(status().isCreated());
    }

    @Test
    void 다른_커플의_답에는_답글을_보거나_달_수_없다() throws Exception {
        User a = newUser("가", Gender.FEMALE);
        User b = newUser("나", Gender.MALE);
        Couple other = coupleRepository.save(Couple.connect(a, b, DAY1.atTime(8, 0)));
        CoupleQuestion othersQuestion = assign(other, 1);
        Answer othersAnswer = answer(a, othersQuestion);
        answer(b, othersQuestion);

        writeReply(minji, othersAnswer.getId(), reply("끼어들기"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ANSWER_NOT_FOUND"));
        replies(minji, othersAnswer.getId())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("ANSWER_NOT_FOUND"));
    }

    // ---------- 콕 찌르기 ----------

    @Test
    void 나만_답했으면_콕_찌를_수_있고_남은_수가_나온다() throws Exception {
        answer(minji, question);

        poke(minji, question)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sentToday").value(1))
                .andExpect(jsonPath("$.remainingToday").value(2));

        assertThat(pokeRepository.findAll()).singleElement().satisfies(p -> {
            assertThat(p.getType()).isEqualTo(PokeType.QNA);
            assertThat(p.getCoupleQuestion().getId()).isEqualTo(question.getId());
            assertThat(p.getSender().getId()).isEqualTo(minji.getId());
            assertThat(p.getReceiver().getId()).isEqualTo(junho.getId());
        });
        assertThat(events.stream(PokeSentEvent.class)).containsExactly(new PokeSentEvent(
                PokeType.QNA, couple.getId(), question.getId(), minji.getId(), junho.getId()));
    }

    @Test
    void 하루_4번째_콕은_POKE_LIMIT_EXCEEDED() throws Exception {
        answer(minji, question);
        poke(minji, question).andExpect(jsonPath("$.remainingToday").value(2));
        poke(minji, question).andExpect(jsonPath("$.remainingToday").value(1));
        poke(minji, question).andExpect(jsonPath("$.remainingToday").value(0));

        poke(minji, question)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("POKE_LIMIT_EXCEEDED"));
        assertThat(pokeRepository.count()).isEqualTo(3);
        assertThat(events.stream(PokeSentEvent.class)).hasSize(3);
    }

    @Test
    void 한국_시간_0시가_지나면_다시_3번_찌를_수_있다() throws Exception {
        answer(minji, question);
        setNow(DAY1.atTime(23, 59));
        for (int i = 0; i < 3; i++) {
            poke(minji, question).andExpect(status().isCreated());
        }
        poke(minji, question).andExpect(status().isTooManyRequests());

        setNow(DAY1.plusDays(1).atStartOfDay());
        poke(minji, question)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sentToday").value(1));
    }

    @Test
    void 공부방_콕_찌르기는_문답_3번에_세지_않는다() throws Exception {
        for (int i = 0; i < 3; i++) {
            pokeRepository.save(Poke.ofStudy(minji, junho, DAY1.atTime(8, i)));
        }
        answer(minji, question);

        poke(minji, question)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sentToday").value(1));
    }

    @Test
    void 내가_안_답했으면_콕_찌를_수_없다() throws Exception {
        poke(minji, question)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("POKE_NEEDS_MY_ANSWER"));
        assertThat(pokeRepository.count()).isZero();
    }

    @Test
    void 상대가_이미_답했으면_콕_찌를_수_없다() throws Exception {
        answer(minji, question);
        answer(junho, question);

        poke(minji, question)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PARTNER_ALREADY_ANSWERED"));
        assertThat(events.stream(PokeSentEvent.class)).isEmpty();
    }

    @Test
    void 다른_커플의_질문으로는_콕_찌를_수_없다() throws Exception {
        User a = newUser("가", Gender.FEMALE);
        User b = newUser("나", Gender.MALE);
        CoupleQuestion othersQuestion = assign(coupleRepository.save(Couple.connect(a, b, DAY1.atTime(8, 0))), 1);

        poke(minji, othersQuestion)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("COUPLE_QUESTION_NOT_FOUND"));
    }

    @Test
    void 커플이_아니면_NOT_COUPLED() throws Exception {
        User single = newUser("혼자", Gender.FEMALE);

        poke(single, question)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    // ---------- 도우미 ----------

    private void setNow(LocalDateTime seoulTime) {
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(seoulTime.atZone(SEOUL).toInstant());
    }

    private User newUser(String nickname, Gender gender) {
        User user = User.ofSocial(Provider.KAKAO, "reply-poke-test-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, gender);
        return userRepository.save(user);
    }

    private CoupleQuestion assign(Couple target, long questionId) {
        return coupleQuestionRepository.save(CoupleQuestion.of(
                target, questionRepository.findById(questionId).orElseThrow(), 1, DAY1));
    }

    /** 답글·콕 찌르기만 보는 테스트라 답은 API를 거치지 않고 바로 저장한다 */
    private Answer answer(User user, CoupleQuestion target) {
        return answerRepository.save(Answer.of(target, user, user.getNickname() + "의 답", null, DAY1.atTime(10, 0)));
    }

    private static String reply(String content) {
        return "{\"content\":\"" + content + "\"}";
    }

    private ResultActions writeReply(User user, long answerId, String body) throws Exception {
        return mockMvc.perform(post("/api/qna/answers/" + answerId + "/replies")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private ResultActions replies(User user, long answerId) throws Exception {
        return mockMvc.perform(get("/api/qna/answers/" + answerId + "/replies")
                .header("Authorization", bearer(user)));
    }

    private ResultActions poke(User user, CoupleQuestion target) throws Exception {
        return mockMvc.perform(post("/api/qna/questions/" + target.getId() + "/pokes")
                .header("Authorization", bearer(user)));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
