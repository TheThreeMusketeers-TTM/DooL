package com.dool.domain.shop;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.couple.repository.InviteCodeRepository;
import com.dool.domain.pet.repository.PetLogRepository;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.shop.repository.CoinLogRepository;
import com.dool.domain.shop.repository.CoupleItemRepository;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

/**
 * 두 사람이 동시에 눌러도 코인이 두 번 빠지지 않는지 실제 스레드 두 개로 확인한다.
 * 트랜잭션을 롤백하지 않고 실제로 저장하므로, 끝나면 이 테스트가 만든 표의 행을 모두 지운다
 * (다른 테스트는 롤백해서 이 표들이 비어 있다)
 */
@SpringBootTest
class PurchaseConcurrencyTest {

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
    private CoupleItemRepository coupleItemRepository;

    @Autowired
    private CoinLogRepository coinLogRepository;

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private PetLogRepository petLogRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User minji;
    private User junho;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        minji = newUser();
        junho = newUser();
        connect(minji, junho);
    }

    @AfterEach
    void cleanUp() {
        coinLogRepository.deleteAllInBatch();
        coupleItemRepository.deleteAllInBatch();
        petLogRepository.deleteAllInBatch();
        petRepository.deleteAllInBatch();
        inviteCodeRepository.deleteAllInBatch();
        coupleRepository.deleteAllInBatch();
        userRepository.deleteAllInBatch();
    }

    @Test
    void 같은_아이템을_동시에_사면_하나만_사진다() throws Exception {
        giveCoins(1000);

        List<Integer> results = pressAtOnce(
                () -> purchase(minji, "dress-sky"),
                () -> purchase(junho, "dress-sky"));

        assertThat(results).containsExactlyInAnyOrder(200, 409);
        assertThat(coins()).isEqualTo(720);
        assertThat(coupleItemRepository.count()).isEqualTo(1);
        assertThat(coinLogRepository.count()).isEqualTo(1);
    }

    @Test
    void 한_번_살_코인만_있으면_동시에_눌러도_하나만_사진다() throws Exception {
        giveCoins(300);

        List<Integer> results = pressAtOnce(
                () -> purchase(minji, "dress-sky"),
                () -> purchase(junho, "shoes-sneakers"));

        assertThat(results).containsExactlyInAnyOrder(200, 409);
        assertThat(coins()).isIn(20, 140).isGreaterThanOrEqualTo(0);
        assertThat(coupleItemRepository.count()).isEqualTo(1);
    }

    @Test
    void 간식을_동시에_사면_둘_다_반영된다() throws Exception {
        giveCoins(260);

        List<Integer> results = pressAtOnce(
                () -> purchase(minji, "snack-5"),
                () -> purchase(junho, "snack-5"));

        assertThat(results).containsExactly(200, 200);
        assertThat(coins()).isZero();
        assertThat(petRepository.findAll()).singleElement().satisfies(pet -> assertThat(pet.getSnacks()).isEqualTo(10));
        assertThat(coinLogRepository.count()).isEqualTo(2);
    }

    // ---------- 도우미 ----------

    private int purchase(User user, String code) throws Exception {
        return mockMvc.perform(post("/api/shop/items/" + code + "/purchase").header("Authorization", bearer(user)))
                .andReturn().getResponse().getStatus();
    }

    /** 두 요청을 같은 순간에 보내고 응답 코드를 모은다 */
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

    private void giveCoins(int amount) {
        Couple couple = coupleRepository.findByMember(minji.getId()).orElseThrow();
        couple.addCoins(amount);
        coupleRepository.save(couple);
    }

    private int coins() {
        return coupleRepository.findByMember(minji.getId()).orElseThrow().getCoins();
    }

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "concurrency-test-" + SEQ.incrementAndGet(), null));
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
