package com.dool.domain.study;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.notification.repository.NotificationRepository;
import com.dool.domain.couple.repository.InviteCodeRepository;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.study.repository.StudySessionRepository;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

/** 시작을 동시에 두 번 보내도 타이머가 하나인지 실제 스레드로 확인한다. 저장한 행은 끝나면 지운다 */
@SpringBootTest
class StudyConcurrencyTest {

    private static final AtomicInteger SEQ = new AtomicInteger();

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private InviteCodeRepository inviteCodeRepository;

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private StudySessionRepository studySessionRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;

    @AfterEach
    void cleanUp() {
        notificationRepository.deleteAllInBatch();
        studySessionRepository.deleteAllInBatch();
        petRepository.deleteAllInBatch();
        inviteCodeRepository.deleteAllInBatch();
        coupleRepository.deleteAllInBatch();
        userRepository.deleteAllInBatch();
    }

    @Test
    void 시작을_동시에_두_번_눌러도_타이머는_하나다() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        User minji = newUser();
        connect(minji, newUser());

        List<Integer> results = pressAtOnce(() -> start(minji), () -> start(minji));

        assertThat(results).containsExactly(200, 200);
        assertThat(studySessionRepository.findByUserId(minji.getId())).hasSize(1);
    }

    // ---------- 도우미 ----------

    private int start(User user) throws Exception {
        return mockMvc.perform(post("/api/study/start").header("Authorization", bearer(user)))
                .andReturn().getResponse().getStatus();
    }

    @SafeVarargs
    private List<Integer> pressAtOnce(Callable<Integer>... requests) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(requests.length);
        CyclicBarrier start = new CyclicBarrier(requests.length);
        try {
            List<Future<Integer>> futures = new ArrayList<>();
            for (Callable<Integer> request : requests) {
                futures.add(pool.submit(() -> {
                    start.await(5, TimeUnit.SECONDS);
                    return request.call();
                }));
            }
            List<Integer> results = new ArrayList<>();
            for (Future<Integer> future : futures) {
                results.add(future.get(20, TimeUnit.SECONDS));
            }
            return results;
        } finally {
            pool.shutdownNow();
        }
    }

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "study-concurrency-" + SEQ.incrementAndGet(), null));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private void connect(User owner, User joiner) throws Exception {
        String body = mockMvc.perform(post("/api/couples/invite-code").header("Authorization", bearer(owner)))
                .andReturn().getResponse().getContentAsString();
        int i = body.indexOf("\"code\":\"") + 8;
        String code = body.substring(i, body.indexOf('"', i));
        mockMvc.perform(post("/api/couples/connect")
                        .header("Authorization", bearer(joiner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"" + code + "\"}"))
                .andExpect(status().isOk());
    }
}
