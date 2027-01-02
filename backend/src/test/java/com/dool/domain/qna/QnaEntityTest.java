package com.dool.domain.qna;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Poke;
import com.dool.domain.qna.entity.PokeType;
import com.dool.domain.qna.entity.Question;
import com.dool.domain.qna.entity.QuestionCategory;
import com.dool.domain.qna.entity.QuestionType;
import com.dool.domain.qna.entity.Reply;
import com.dool.domain.qna.repository.AnswerRepository;
import com.dool.domain.qna.repository.CoupleQuestionRepository;
import com.dool.domain.qna.repository.PokeRepository;
import com.dool.domain.qna.repository.QuestionRepository;
import com.dool.domain.qna.repository.ReplyRepository;
import com.dool.domain.qna.service.QuestionSeeder;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.LongStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class QnaEntityTest {

    /** questions.csv의 질문 수. 질문을 더 넣으면 같이 고친다 */
    private static final int QUESTION_COUNT = 365;
    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 21);
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 21, 9, 0);

    @Autowired
    private EntityManager em;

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
    private PokeRepository pokeRepository;

    @Autowired
    private QuestionSeeder questionSeeder;

    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        minji = userRepository.save(User.ofSocial(Provider.KAKAO, "qna-" + SEQ.incrementAndGet(), null));
        junho = userRepository.save(User.ofSocial(Provider.KAKAO, "qna-" + SEQ.incrementAndGet(), null));
        couple = coupleRepository.save(Couple.connect(minji, junho, NOW));
    }

    private CoupleQuestion assign(long questionId, int no, LocalDate date) {
        Question question = questionRepository.findById(questionId).orElseThrow();
        return coupleQuestionRepository.save(CoupleQuestion.of(couple, question, no, date));
    }

    private void flushAndClear() {
        em.flush();
        em.clear();
    }

    // ---------- 질문 데이터 ----------

    @Test
    void 서버가_시작하면_CSV_질문이_모두_들어가_있다() {
        assertThat(questionRepository.count()).isEqualTo(QUESTION_COUNT);

        Question first = questionRepository.findById(1L).orElseThrow();
        assertThat(first.getCategory()).isEqualTo(QuestionCategory.VALUES);
        assertThat(first.getType()).isEqualTo(QuestionType.TEXT);

        Question photo = questionRepository.findById(16L).orElseThrow();
        assertThat(photo.getCategory()).isEqualTo(QuestionCategory.PHOTO);
        assertThat(photo.getType()).isEqualTo(QuestionType.PHOTO);
    }

    @Test
    void 질문을_다시_넣어도_이미_있는_번호는_건너뛴다() {
        assertThat(questionSeeder.seed()).isZero();
        assertThat(questionRepository.count()).isEqualTo(QUESTION_COUNT);
    }

    @Test
    void DB에_없는_번호의_질문만_추가한다() {
        long lastId = QUESTION_COUNT;
        questionRepository.deleteById(lastId);
        flushAndClear();

        assertThat(questionSeeder.seed()).isEqualTo(1);
        assertThat(questionRepository.existsById(lastId)).isTrue();
        assertThat(questionRepository.count()).isEqualTo(QUESTION_COUNT);
    }

    @Test
    void 아무도_안_받은_질문은_CSV와_다르면_문장과_분류를_고친다() {
        Question csv = changeInDb(3L, QuestionCategory.PHOTO, QuestionType.PHOTO, "옛 문장");

        assertThat(questionSeeder.seed()).isZero();
        flushAndClear();

        assertThat(questionRepository.findById(3L).orElseThrow().sameAs(csv)).isTrue();
        assertThat(questionRepository.count()).isEqualTo(QUESTION_COUNT);
    }

    @Test
    void 분류만_달라도_CSV에_맞춘다() {
        String content = questionRepository.findById(3L).orElseThrow().getContent();
        Question csv = changeInDb(3L, QuestionCategory.MEMORY, QuestionType.TEXT, content);

        questionSeeder.seed();
        flushAndClear();

        assertThat(questionRepository.findById(3L).orElseThrow().getCategory()).isEqualTo(csv.getCategory());
    }

    @Test
    void 이미_받은_커플이_있는_질문은_CSV와_달라도_그대로_둔다() {
        changeInDb(3L, QuestionCategory.VALUES, QuestionType.TEXT, "옛 문장");
        Question notAssigned = changeInDb(4L, QuestionCategory.DAILY, QuestionType.TEXT, "옛 문장");
        assign(3L, 1, TODAY);
        flushAndClear();

        questionSeeder.seed();
        flushAndClear();

        Question assigned = questionRepository.findById(3L).orElseThrow();
        assertThat(assigned.getContent()).isEqualTo("옛 문장");
        assertThat(assigned.getCategory()).isEqualTo(QuestionCategory.VALUES);
        assertThat(questionRepository.findById(4L).orElseThrow().sameAs(notAssigned)).isTrue();
    }

    /** DB의 질문만 CSV와 다르게 바꾸고, 바꾸기 전 질문(= CSV)을 돌려준다 */
    private Question changeInDb(long id, QuestionCategory category, QuestionType type, String content) {
        Question question = questionRepository.findById(id).orElseThrow();
        Question before = Question.of(id, question.getCategory(), question.getType(), question.getContent());
        question.changeTo(Question.of(id, category, type, content));
        flushAndClear();
        return before;
    }

    @Test
    void 질문_번호는_1번부터_빠짐없이_이어진다() {
        assertThat(questionsInOrder()).extracting(Question::getId)
                .containsExactlyElementsOf(LongStream.rangeClosed(1, QUESTION_COUNT).boxed().toList());
    }

    @Test
    void 띄어쓰기와_문장부호를_빼도_똑같은_질문은_없다() {
        assertThat(questionsInOrder())
                .extracting(question -> question.getContent().replaceAll("[^0-9A-Za-z가-힣]", ""))
                .doesNotHaveDuplicates();
    }

    /** 1~20번은 처음부터 사진 질문이 16~20번에 몰려 있어서 21번부터 본다 */
    @Test
    void 사진_질문_사이에는_글_질문이_2개_이상_있다() {
        List<Long> photoIds = questionsInOrder().stream()
                .filter(question -> question.getType() == QuestionType.PHOTO)
                .map(Question::getId)
                .filter(id -> id >= 20)
                .toList();

        assertThat(photoIds).hasSizeGreaterThan(1);
        for (int i = 1; i < photoIds.size(); i++) {
            assertThat(photoIds.get(i) - photoIds.get(i - 1))
                    .as("%d번과 %d번 사진 질문의 간격", photoIds.get(i - 1), photoIds.get(i))
                    .isGreaterThanOrEqualTo(3);
        }
    }

    private List<Question> questionsInOrder() {
        return questionRepository.findAll(Sort.by("id"));
    }

    @Test
    void 사진_카테고리가_아닌데_PHOTO_타입이면_만들_수_없다() {
        assertThatThrownBy(() -> Question.of(99L, QuestionCategory.DAILY, QuestionType.PHOTO, "질문"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> Question.of(99L, QuestionCategory.PHOTO, QuestionType.TEXT, "질문"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    // ---------- 커플 질문 ----------

    @Test
    void 커플_질문을_저장하고_날짜로_찾는다() {
        assign(1L, 1, TODAY);
        flushAndClear();

        CoupleQuestion found = coupleQuestionRepository.findByCoupleIdAndDate(couple.getId(), TODAY).orElseThrow();
        assertThat(found.getNo()).isEqualTo(1);
        assertThat(found.getQuestion().getId()).isEqualTo(1L);
        assertThat(coupleQuestionRepository.findByCoupleIdAndDate(couple.getId(), TODAY.minusDays(1))).isEmpty();
    }

    @Test
    void 같은_날에는_질문을_두_개_배정할_수_없다() {
        assign(1L, 1, TODAY);

        assertThatThrownBy(() -> {
            assign(2L, 2, TODAY);
            flushAndClear();
        }).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void 같은_질문은_다시_배정할_수_없다() {
        assign(1L, 1, TODAY);

        assertThatThrownBy(() -> {
            assign(1L, 2, TODAY.plusDays(1));
            flushAndClear();
        }).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void 커플별_번호는_겹칠_수_없다() {
        assign(1L, 1, TODAY);

        assertThatThrownBy(() -> {
            assign(2L, 1, TODAY.plusDays(1));
            flushAndClear();
        }).isInstanceOf(DataIntegrityViolationException.class);
    }

    // ---------- 답 ----------

    @Test
    void 답을_저장하고_질문으로_찾는다() {
        CoupleQuestion cq = assign(1L, 1, TODAY);
        answerRepository.save(Answer.of(cq, minji, "서로 거짓말하지 않기", null, NOW));
        answerRepository.save(Answer.of(cq, junho, "연락 잘하기", null, NOW.plusHours(1)));
        flushAndClear();

        assertThat(answerRepository.findByCoupleQuestionId(cq.getId())).hasSize(2);
        Answer mine = answerRepository.findByCoupleQuestionIdAndUserId(cq.getId(), minji.getId()).orElseThrow();
        assertThat(mine.getContent()).isEqualTo("서로 거짓말하지 않기");
        assertThat(mine.getCreatedAt()).isEqualTo(NOW);
        assertThat(mine.isEdited()).isFalse();
    }

    @Test
    void 사진_답은_사진_주소를_저장한다() {
        CoupleQuestion cq = assign(16L, 1, TODAY);
        answerRepository.save(Answer.of(cq, minji, null, "https://example.com/photo.jpg", NOW));
        flushAndClear();

        Answer found = answerRepository.findByCoupleQuestionIdAndUserId(cq.getId(), minji.getId()).orElseThrow();
        assertThat(found.getPhotoUrl()).isEqualTo("https://example.com/photo.jpg");
        assertThat(found.getContent()).isNull();
    }

    @Test
    void 답을_고치면_수정_시각이_남는다() {
        CoupleQuestion cq = assign(1L, 1, TODAY);
        Answer answer = answerRepository.save(Answer.of(cq, minji, "처음 답", null, NOW));
        flushAndClear();

        Answer loaded = answerRepository.findById(answer.getId()).orElseThrow();
        loaded.edit("고친 답", null, NOW.plusMinutes(30));
        flushAndClear();

        Answer edited = answerRepository.findById(answer.getId()).orElseThrow();
        assertThat(edited.getContent()).isEqualTo("고친 답");
        assertThat(edited.getUpdatedAt()).isEqualTo(NOW.plusMinutes(30));
        assertThat(edited.isEdited()).isTrue();
    }

    @Test
    void 한_사람은_같은_질문에_답을_두_개_쓸_수_없다() {
        CoupleQuestion cq = assign(1L, 1, TODAY);
        answerRepository.save(Answer.of(cq, minji, "첫 번째", null, NOW));

        assertThatThrownBy(() -> {
            answerRepository.save(Answer.of(cq, minji, "두 번째", null, NOW));
            flushAndClear();
        }).isInstanceOf(DataIntegrityViolationException.class);
    }

    // ---------- 답글 · 콕 찌르기 ----------

    @Test
    void 답글을_저장하고_답으로_찾는다() {
        CoupleQuestion cq = assign(1L, 1, TODAY);
        Answer answer = answerRepository.save(Answer.of(cq, junho, "연락 잘하기", null, NOW));
        replyRepository.save(Reply.of(answer, minji, "나도 노력할게", NOW.plusMinutes(5)));
        replyRepository.save(Reply.of(answer, junho, "고마워", NOW.plusMinutes(10)));
        flushAndClear();

        assertThat(replyRepository.findByAnswerIdOrderByCreatedAtAsc(answer.getId()))
                .extracting(Reply::getContent)
                .containsExactly("나도 노력할게", "고마워");
    }

    @Test
    void 문답_콕_찌르기를_저장하면_커플_질문과_종류가_남는다() {
        CoupleQuestion cq = assign(1L, 1, TODAY);
        Poke poke = pokeRepository.save(Poke.ofQna(cq, minji, junho, NOW));
        flushAndClear();

        Poke found = pokeRepository.findById(poke.getId()).orElseThrow();
        assertThat(found.getType()).isEqualTo(PokeType.QNA);
        assertThat(found.getCoupleQuestion().getId()).isEqualTo(cq.getId());
        assertThat(found.getSender().getId()).isEqualTo(minji.getId());
        assertThat(found.getReceiver().getId()).isEqualTo(junho.getId());
        assertThat(found.getCreatedAt()).isEqualTo(NOW);
    }

    @Test
    void 공부방_콕_찌르기는_커플_질문_없이_저장한다() {
        Poke poke = pokeRepository.save(Poke.ofStudy(minji, junho, NOW));
        flushAndClear();

        Poke found = pokeRepository.findById(poke.getId()).orElseThrow();
        assertThat(found.getType()).isEqualTo(PokeType.STUDY);
        assertThat(found.getCoupleQuestion()).isNull();
    }

    @Test
    void 문답_콕_찌르기는_커플_질문_없이_만들_수_없다() {
        assertThatThrownBy(() -> Poke.ofQna(null, minji, junho, NOW))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void 하루_동안_보낸_문답_콕_찌르기만_센다() {
        CoupleQuestion cq = assign(1L, 1, TODAY);
        pokeRepository.save(Poke.ofQna(cq, minji, junho, NOW));
        pokeRepository.save(Poke.ofQna(cq, minji, junho, NOW.plusHours(1)));
        pokeRepository.save(Poke.ofQna(cq, minji, junho, TODAY.minusDays(1).atTime(23, 59))); // 어제
        pokeRepository.save(Poke.ofQna(cq, junho, minji, NOW)); // 다른 사람이 보냄
        pokeRepository.save(Poke.ofStudy(minji, junho, NOW)); // 공부방
        pokeRepository.save(Poke.ofStudy(minji, junho, NOW.plusMinutes(1)));
        flushAndClear();

        long count = pokeRepository.countBySenderIdAndTypeAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                minji.getId(), PokeType.QNA, TODAY.atStartOfDay(), TODAY.plusDays(1).atStartOfDay());
        assertThat(count).isEqualTo(2);
    }
}
