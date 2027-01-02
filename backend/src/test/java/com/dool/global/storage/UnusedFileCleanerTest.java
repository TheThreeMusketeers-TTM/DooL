package com.dool.global.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.mypage.entity.QnaBookCover;
import com.dool.domain.qna.dto.AnswerRequest;
import com.dool.domain.qna.entity.Answer;
import com.dool.domain.qna.entity.CoupleQuestion;
import com.dool.domain.qna.entity.Question;
import com.dool.domain.qna.service.AnswerService;
import com.dool.domain.timelapse.entity.Clip;
import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.entity.TravelRegion;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.global.auth.JwtProvider;
import jakarta.persistence.EntityManager;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;

/**
 * 안 쓰는 파일 지우기 (DL-128). 파일은 DB 저장이 끝난 뒤에 지우므로 @Transactional 없이 실제로 저장하고,
 * 끝나면 만든 데이터를 직접 지운다.
 */
@SpringBootTest
class UnusedFileCleanerTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final Path UPLOADS = Path.of("build/test-uploads").toAbsolutePath();
    private static final long PHOTO_QUESTION_ID = 16L;
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 21, 9, 0);

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private TransactionTemplate transaction;

    @Autowired
    private ApplicationEventPublisher eventPublisher;

    @Autowired
    private AnswerService answerService;

    @Autowired
    private JwtProvider jwtProvider;

    private final List<Object> saved = new ArrayList<>();
    private final List<Path> files = new ArrayList<>();
    private User minji;
    private User junho;
    private Couple couple;
    private CoupleQuestion question;

    @BeforeEach
    void setUp() {
        minji = save(newUser("민지"));
        junho = save(newUser("준호"));
        couple = save(Couple.connect(minji, junho, NOW));
        question = save(CoupleQuestion.of(
                couple, entityManager.find(Question.class, PHOTO_QUESTION_ID), 1, NOW.toLocalDate()));
    }

    @AfterEach
    void tearDown() throws IOException {
        Collections.reverse(saved); // 나중에 만든 것부터 지운다
        Collections.reverse(files);
        transaction.executeWithoutResult(status ->
                saved.forEach(entity -> entityManager.remove(entityManager.merge(entity))));
        for (Path file : files) {
            Files.deleteIfExists(file);
        }
    }

    // ---------- 문답 사진 바꾸기 ----------

    @Test
    void 사진을_바꾸면_옛_파일은_지우고_새_파일은_남긴다() throws Exception {
        String oldUrl = image();
        String newUrl = image();
        Answer answer = answer(minji, oldUrl);

        edit(answer, newUrl).andExpect(status().isOk()).andExpect(jsonPath("$.me.answer.photoUrl").value(newUrl));

        waitCleaner();
        assertThat(pathOf(oldUrl)).doesNotExist();
        assertThat(pathOf(newUrl)).exists();
    }

    @Test
    void 같은_사진으로_다시_저장하면_지우지_않는다() throws Exception {
        String url = image();
        Answer answer = answer(minji, url);

        edit(answer, url).andExpect(status().isOk());

        waitCleaner();
        assertThat(pathOf(url)).exists();
    }

    @Test
    void DB_저장이_취소되면_옛_파일을_지우지_않는다() throws Exception {
        String oldUrl = image();
        Answer answer = answer(minji, oldUrl);

        transaction.executeWithoutResult(status -> {
            answerService.edit(minji.getId(), answer.getId(), new AnswerRequest(null, imageUrl()));
            status.setRollbackOnly();
        });

        waitCleaner();
        assertThat(pathOf(oldUrl)).exists();
        assertThat(entityManager.find(Answer.class, answer.getId()).getPhotoUrl()).isEqualTo(oldUrl);
    }

    @Test
    void 파일을_지우지_못해도_답_고치기는_성공하고_다음_파일은_지운다() throws Exception {
        // 파일 자리에 비어 있지 않은 폴더를 두면 지우기가 실패한다
        String oldUrl = imageUrl();
        Path blocked = pathOf(oldUrl);
        Files.createDirectories(blocked);
        files.add(blocked);
        files.add(Files.writeString(blocked.resolve("inside.txt"), "x"));
        String newUrl = image();
        Answer answer = answer(minji, oldUrl);

        edit(answer, newUrl).andExpect(status().isOk());

        waitCleaner();
        assertThat(blocked).exists();
        assertThat(entityManager.find(Answer.class, answer.getId()).getPhotoUrl()).isEqualTo(newUrl);
    }

    // ---------- 다른 곳에서 쓰는 파일 ----------

    @Test
    void 짝꿍_답에서_쓰는_사진은_지우지_않는다() throws Exception {
        String shared = image();
        Answer mine = answer(minji, shared);
        answer(junho, shared);

        edit(mine, image()).andExpect(status().isOk());

        waitCleaner();
        assertThat(pathOf(shared)).exists();
    }

    @Test
    void 여행_사진에서_쓰는_사진은_지우지_않는다() throws Exception {
        String url = image();
        LocalDate day = NOW.toLocalDate();
        save(TravelLog.of(couple, minji, TravelRegion.SEOUL, day, null, "여행", List.of(url), NOW));

        unused(url);

        waitCleaner();
        assertThat(pathOf(url)).exists();
    }

    @Test
    void 서재_표지에서_쓰는_사진은_지우지_않는다() throws Exception {
        String url = image();
        save(QnaBookCover.of(couple, 2026, null, null, QnaBookCover.DEFAULT_PALETTE_KEY, null, url, NOW));

        unused(url);

        waitCleaner();
        assertThat(pathOf(url)).exists();
    }

    @Test
    void 클립에서_쓰는_영상은_남기고_안_쓰는_영상은_지운다() throws Exception {
        String used = file("videos/2026/12/" + UUID.randomUUID() + ".mp4");
        String notUsed = file("videos/2026/12/" + UUID.randomUUID() + ".mp4");
        save(Clip.of(couple, minji, new BigDecimal("3.0"), used, NOW));

        unused(used);
        unused(notUsed);

        waitCleaner();
        assertThat(pathOf(used)).exists();
        assertThat(pathOf(notUsed)).doesNotExist();
    }

    // ---------- 지우면 안 되는 주소 ----------

    @Test
    void 주간_영상과_업로드_주소가_아닌_것은_지우지_않는다() throws Exception {
        String weekly = file("weekly/" + couple.getId() + "/" + "a".repeat(64) + ".mp4");
        String other = file("images/2026/12/cleaner-" + SEQ.incrementAndGet() + ".jpg");

        unused(weekly);
        unused(other);
        unused("/files/images/../" + other.substring("/files/".length()));
        unused("https://example.com/a.jpg");
        unused(null);

        waitCleaner();
        assertThat(pathOf(weekly)).exists();
        assertThat(pathOf(other)).exists();
    }

    @Test
    void 이미_없는_파일이어도_오류가_나지_않는다() throws Exception {
        unused(imageUrl());

        waitCleaner();
    }

    // ---------- 도우미 ----------

    private void unused(String url) {
        transaction.executeWithoutResult(status -> eventPublisher.publishEvent(new UnusedFileEvent(url)));
    }

    /** 지우는 스레드가 하나라서, 마지막에 보낸 파일이 없어지면 앞의 일도 모두 끝난 것이다 */
    private void waitCleaner() throws Exception {
        String last = image();
        unused(last);
        for (int i = 0; i < 100 && Files.exists(pathOf(last)); i++) {
            Thread.sleep(50);
        }
        assertThat(pathOf(last)).doesNotExist();
    }

    private ResultActions edit(Answer answer, String url) throws Exception {
        return MockMvcBuilders.webAppContextSetup(context).build().perform(patch("/api/qna/answers/" + answer.getId())
                .header("Authorization", "Bearer " + jwtProvider.createAccessToken(answer.getUser().getId()))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"photoUrl\":\"" + url + "\"}"));
    }

    private Answer answer(User user, String url) {
        return save(Answer.of(question, user, null, url, NOW));
    }

    private static User newUser(String nickname) {
        User user = User.ofSocial(Provider.KAKAO, "cleaner-test-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, Gender.FEMALE);
        return user;
    }

    private <T> T save(T entity) {
        transaction.executeWithoutResult(status -> entityManager.persist(entity));
        saved.add(entity);
        return entity;
    }

    private String image() throws IOException {
        return file(imageUrl().substring("/files/".length()));
    }

    private static String imageUrl() {
        return "/files/images/2026/12/" + UUID.randomUUID() + ".jpg";
    }

    private String file(String key) throws IOException {
        Path path = UPLOADS.resolve(key);
        Files.createDirectories(path.getParent());
        files.add(Files.writeString(path, "내용"));
        return "/files/" + key;
    }

    private static Path pathOf(String url) {
        return UPLOADS.resolve(url.substring("/files/".length()));
    }
}
