package com.dool.domain.pet;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.entity.PetAction;
import com.dool.domain.pet.entity.PetLog;
import com.dool.domain.pet.entity.PetSpecies;
import com.dool.domain.pet.repository.PetLogRepository;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.pet.service.PetGrowth;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import jakarta.persistence.EntityManager;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@Transactional
class PetApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private PetLogRepository petLogRepository;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private EntityManager entityManager;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        minji = newUser();
        junho = newUser();
        connect(minji, junho);
        couple = coupleRepository.findByMember(minji.getId()).orElseThrow();
    }

    // ---------- 알 만들기 ----------

    @Test
    void 커플이_연결되면_알이_생긴다() {
        Pet pet = petRepository.findByCoupleId(couple.getId()).orElseThrow();

        assertThat(pet.getLevel()).isEqualTo(1);
        assertThat(pet.getExp()).isZero();
        assertThat(pet.getName()).isNull();
        assertThat(pet.getSpecies()).isIn((Object[]) PetSpecies.values());
    }

    @Test
    void 커플당_펫은_한_마리뿐이다() {
        assertThatThrownBy(() -> {
            petRepository.saveAndFlush(Pet.egg(couple, PetSpecies.HAM, LocalDateTime.now(SEOUL)));
        }).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void 펫이_생기기_전에_연결된_커플은_처음_조회할_때_알을_받는다() throws Exception {
        petRepository.deleteAll();
        entityManager.flush();
        entityManager.clear();

        pet(minji).andExpect(status().isOk()).andExpect(jsonPath("$.level").value(1));
        pet(junho).andExpect(status().isOk());

        assertThat(petRepository.findAll()).hasSize(1);
    }

    // ---------- 조회 ----------

    @Test
    void 알은_종류를_숨기고_처음_상태를_보여준다() throws Exception {
        pet(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kind", nullValue()))
                .andExpect(jsonPath("$.name", nullValue()))
                .andExpect(jsonPath("$.level").value(1))
                .andExpect(jsonPath("$.exp").value(0))
                .andExpect(jsonPath("$.expToNext").value(90))
                .andExpect(jsonPath("$.strokesLeft").value(3));
    }

    @Test
    void 두_사람은_같은_펫을_본다() throws Exception {
        growTo(2, 120);

        String species = petRepository.findByCoupleId(couple.getId()).orElseThrow().getSpecies().name();
        pet(minji).andExpect(jsonPath("$.kind").value(species)).andExpect(jsonPath("$.exp").value(120));
        pet(junho).andExpect(jsonPath("$.kind").value(species)).andExpect(jsonPath("$.exp").value(120));
    }

    @Test
    void 알이_깨면_종류와_다음_레벨_경험치가_나온다() throws Exception {
        growTo(2, 0);
        ReflectionTestUtils.setField(petRepository.findByCoupleId(couple.getId()).orElseThrow(), "name", "햄찌");

        pet(minji)
                .andExpect(jsonPath("$.kind").isString())
                .andExpect(jsonPath("$.name").value("햄찌"))
                .andExpect(jsonPath("$.level").value(2))
                .andExpect(jsonPath("$.expToNext").value(700));
    }

    @Test
    void 다_큰_펫은_다음_레벨_경험치가_0이다() throws Exception {
        growTo(5, 0);

        pet(minji).andExpect(jsonPath("$.level").value(5)).andExpect(jsonPath("$.expToNext").value(0));
    }

    @Test
    void 레벨별_필요_경험치는_앱과_같다() {
        assertThat(PetGrowth.expToNext(1)).isEqualTo(90);
        assertThat(PetGrowth.expToNext(2)).isEqualTo(700);
        assertThat(PetGrowth.expToNext(3)).isEqualTo(1500);
        assertThat(PetGrowth.expToNext(4)).isEqualTo(3000);
        assertThat(PetGrowth.expToNext(5)).isZero();
    }

    // ---------- 오늘 남은 쓰다듬기 ----------

    @Test
    void 오늘_쓰다듬은_만큼_남은_횟수가_줄어든다() throws Exception {
        log(minji, PetAction.STROKE, startOfToday());
        log(minji, PetAction.STROKE, startOfToday().plusHours(1));

        pet(minji).andExpect(jsonPath("$.strokesLeft").value(1));
    }

    @Test
    void 남은_횟수는_사람마다_따로_센다() throws Exception {
        log(junho, PetAction.STROKE, startOfToday());
        log(junho, PetAction.STROKE, startOfToday());
        log(junho, PetAction.STROKE, startOfToday());

        pet(junho).andExpect(jsonPath("$.strokesLeft").value(0));
        pet(minji).andExpect(jsonPath("$.strokesLeft").value(3));
    }

    @Test
    void 어제_쓰다듬은_건_세지_않는다() throws Exception {
        log(minji, PetAction.STROKE, startOfToday().minusSeconds(1));

        pet(minji).andExpect(jsonPath("$.strokesLeft").value(3));
    }

    @Test
    void 간식은_쓰다듬기_횟수에_넣지_않는다() throws Exception {
        log(minji, PetAction.SNACK, startOfToday());

        pet(minji).andExpect(jsonPath("$.strokesLeft").value(3));
    }

    @Test
    void 횟수를_넘겨도_남은_횟수는_음수가_되지_않는다() throws Exception {
        for (int i = 0; i < 4; i++) {
            log(minji, PetAction.STROKE, startOfToday());
        }

        pet(minji).andExpect(jsonPath("$.strokesLeft").value(0));
    }

    // ---------- 권한 ----------

    @Test
    void 커플이_아니면_펫을_볼_수_없다() throws Exception {
        pet(newUser())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    @Test
    void 토큰_없이는_볼_수_없다() throws Exception {
        mockMvc.perform(get("/api/pets/me")).andExpect(status().isUnauthorized());
    }

    // ---------- 도우미 ----------

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "pet-test-" + SEQ.incrementAndGet(), null));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private ResultActions pet(User user) throws Exception {
        return mockMvc.perform(get("/api/pets/me").header("Authorization", bearer(user)));
    }

    private void growTo(int level, int exp) {
        Pet pet = petRepository.findByCoupleId(couple.getId()).orElseThrow();
        ReflectionTestUtils.setField(pet, "level", level);
        ReflectionTestUtils.setField(pet, "exp", exp);
    }

    private void log(User user, PetAction action, LocalDateTime at) {
        Pet pet = petRepository.findByCoupleId(couple.getId()).orElseThrow();
        petLogRepository.save(PetLog.of(pet, user, action, 5, at));
    }

    private LocalDateTime startOfToday() {
        return java.time.LocalDate.now(SEOUL).atStartOfDay();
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
