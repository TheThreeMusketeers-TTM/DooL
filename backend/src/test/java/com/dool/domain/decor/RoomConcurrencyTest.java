package com.dool.domain.decor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.couple.repository.InviteCodeRepository;
import com.dool.domain.decor.repository.RoomRepository;
import com.dool.domain.pet.repository.PetLogRepository;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.shop.entity.CoupleItem;
import com.dool.domain.shop.repository.CoinLogRepository;
import com.dool.domain.shop.repository.CoupleItemRepository;
import com.dool.domain.shop.repository.ItemRepository;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.time.LocalDateTime;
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
 * 두 사람이 동시에 방을 저장해도 하나씩 차례로 처리되어 나중 것이 남는지 실제 스레드 두 개로 확인한다.
 * 트랜잭션을 롤백하지 않고 실제로 저장하므로, 끝나면 이 테스트가 만든 표의 행을 모두 지운다
 * (다른 테스트는 롤백해서 이 표들이 비어 있다)
 */
@SpringBootTest
class RoomConcurrencyTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final String SET_A =
            "{\"furniture\":[{\"item\":\"BED\",\"x\":10,\"y\":100,\"z\":0}]}";
    private static final String SET_B =
            "{\"furniture\":[{\"item\":\"SOFA\",\"x\":5,\"y\":5,\"z\":0},{\"item\":\"BED\",\"x\":50,\"y\":60,\"z\":1}]}";

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private InviteCodeRepository inviteCodeRepository;

    @Autowired
    private ItemRepository itemRepository;

    @Autowired
    private CoupleItemRepository coupleItemRepository;

    @Autowired
    private CoinLogRepository coinLogRepository;

    @Autowired
    private RoomRepository roomRepository;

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
        Couple couple = coupleRepository.findByMember(minji.getId()).orElseThrow();
        for (String code : new String[] {"room-bed", "room-sofa"}) {
            coupleItemRepository.save(CoupleItem.of(couple, itemRepository.findByCode(code).orElseThrow(), LocalDateTime.now()));
        }
    }

    @AfterEach
    void cleanUp() {
        roomRepository.deleteAll();
        coinLogRepository.deleteAllInBatch();
        coupleItemRepository.deleteAllInBatch();
        petLogRepository.deleteAllInBatch();
        petRepository.deleteAllInBatch();
        inviteCodeRepository.deleteAllInBatch();
        coupleRepository.deleteAllInBatch();
        userRepository.deleteAllInBatch();
    }

    @Test
    void 처음_저장을_동시에_해도_방은_하나이고_둘_중_하나가_남는다() throws Exception {
        List<Integer> results = pressAtOnce(() -> save(minji, SET_A), () -> save(junho, SET_B));

        assertThat(results).containsExactly(200, 200);
        assertThat(roomRepository.count()).isEqualTo(1);
        assertOneOfTheTwo();
    }

    @Test
    void 이미_있는_방을_동시에_저장해도_가구가_섞이거나_남지_않는다() throws Exception {
        assertThat(save(minji, SET_A)).isEqualTo(200);

        List<Integer> results = pressAtOnce(() -> save(minji, SET_B), () -> save(junho, SET_A));

        assertThat(results).containsExactly(200, 200);
        assertThat(roomRepository.count()).isEqualTo(1);
        assertOneOfTheTwo();
    }

    // ---------- 도우미 ----------

    /** 방의 가구가 A나 B 중 하나와 정확히 같다 (둘이 섞이거나 옛 가구가 남지 않았다) */
    private void assertOneOfTheTwo() throws Exception {
        String body = mockMvc.perform(get("/api/rooms/me").header("Authorization", bearer(minji)))
                .andReturn().getResponse().getContentAsString();
        int count = body.split("\"item\"", -1).length - 1;
        boolean isA = count == 1 && body.contains("\"x\":10");
        boolean isB = count == 2 && body.contains("\"item\":\"SOFA\"") && body.contains("\"x\":50");
        assertThat(isA || isB).as(body).isTrue();
    }

    private int save(User user, String json) throws Exception {
        return mockMvc.perform(put("/api/rooms/me")
                        .header("Authorization", bearer(user))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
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
        return userRepository.save(User.ofSocial(Provider.KAKAO, "room-concurrency-" + SEQ.incrementAndGet(), null));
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
