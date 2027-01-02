package com.dool.domain.reward;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.reward.entity.MissionCompletion;
import com.dool.domain.reward.event.MissionCompletedEvent;
import com.dool.domain.reward.repository.MissionCompletionRepository;
import com.dool.domain.shop.repository.CoinLogRepository;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@Transactional
class RewardApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();

    @Autowired
    private WebApplicationContext context;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private CoupleRepository coupleRepository;
    @Autowired
    private PetRepository petRepository;
    @Autowired
    private MissionCompletionRepository completionRepository;
    @Autowired
    private CoinLogRepository coinLogRepository;
    @Autowired
    private ApplicationEventPublisher eventPublisher;
    @Autowired
    private JwtProvider jwtProvider;
    @Autowired
    private Clock clock;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        minji = newUser();
        junho = newUser();
        couple = coupleRepository.save(Couple.connect(minji, junho, LocalDateTime.now(clock)));
    }

    @Test
    void 한_사람이_끝내면_간식만_받는다() {
        complete(minji);

        assertThat(pet().getSnacks()).isEqualTo(1);
        assertThat(couple.getCoins()).isZero();
    }

    @Test
    void 둘_다_끝내면_간식_2개와_코인_20을_받는다() {
        complete(minji);
        finish(junho);

        assertThat(pet().getSnacks()).isEqualTo(2);
        assertThat(couple.getCoins()).isEqualTo(20);
        assertThat(coinLogRepository.count()).isEqualTo(1);
    }

    @Test
    void 같은_날_다시_끝내도_간식은_더_받지_않는다() {
        complete(minji);
        finish(junho);
        complete(minji);
        complete(junho);

        assertThat(pet().getSnacks()).isEqualTo(2);
        assertThat(couple.getCoins()).isEqualTo(20);
    }

    @Test
    void 일곱째_날에는_60을_더_받는다() {
        past(1, 6);
        complete(minji);
        finish(junho);

        assertThat(couple.getCoins()).isEqualTo(80);
    }

    @Test
    void 중간에_하루_비면_처음부터_센다() {
        past(2, 7);
        complete(minji);
        finish(junho);

        assertThat(couple.getCoins()).isEqualTo(20);
    }

    @Test
    void 다음_날_끝내면_코인은_받고_연속으로는_세지_않는다() throws Exception {
        completionRepository.save(MissionCompletion.of(couple, minji, LocalDate.now(clock).minusDays(1)));
        finish(junho);

        assertThat(couple.getCoins()).isEqualTo(20);
        mockMvc.perform(get("/api/rewards/streak")
                        .header("Authorization", "Bearer " + jwtProvider.createAccessToken(minji.getId())))
                .andExpect(jsonPath("$.streak").value(0));
    }

    @Test
    void 연속_일수와_최근_7일을_알려준다() throws Exception {
        past(1, 3);
        complete(junho);

        mockMvc.perform(get("/api/rewards/streak")
                        .header("Authorization", "Bearer " + jwtProvider.createAccessToken(minji.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.streak").value(3))
                .andExpect(jsonPath("$.daysToBonus").value(4))
                .andExpect(jsonPath("$.week.length()").value(7))
                .andExpect(jsonPath("$.week[6].me").value(false))
                .andExpect(jsonPath("$.week[6].partner").value(true))
                .andExpect(jsonPath("$.week[5].me").value(true));
    }

    @Test
    void 펫이_레벨업하면_코인을_받는다() throws Exception {
        Pet pet = petRepository.save(Pet.egg(couple, com.dool.domain.pet.entity.PetSpecies.values()[0],
                LocalDateTime.now(clock)));
        ReflectionTestUtils.setField(pet, "exp", 85);

        mockMvc.perform(post("/api/pets/me/stroke")
                        .header("Authorization", "Bearer " + jwtProvider.createAccessToken(minji.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.leveledUp").value(true));

        assertThat(coupleRepository.findById(couple.getId()).orElseThrow().getCoins()).isEqualTo(30);
    }

    private void complete(User user) {
        eventPublisher.publishEvent(new MissionCompletedEvent(couple.getId(), user.getId(), false));
    }

    /** 상대가 이미 끝낸 것을 내가 끝내는 경우 */
    private void finish(User user) {
        eventPublisher.publishEvent(new MissionCompletedEvent(couple.getId(), user.getId(), true));
    }

    /** from일 전부터 to일 전까지 둘 다 끝낸 것으로 만든다 */
    private void past(int from, int to) {
        LocalDate today = LocalDate.now(clock);
        for (int i = from; i <= to; i++) {
            completionRepository.save(MissionCompletion.of(couple, minji, today.minusDays(i)));
            completionRepository.save(MissionCompletion.of(couple, junho, today.minusDays(i)));
        }
    }

    private Pet pet() {
        return petRepository.findByCoupleId(couple.getId()).orElseThrow();
    }

    private User newUser() {
        String id = "reward" + SEQ.incrementAndGet();
        return userRepository.save(User.ofSocial(Provider.KAKAO, id, null));
    }
}
