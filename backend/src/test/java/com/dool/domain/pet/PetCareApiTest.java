package com.dool.domain.pet;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.pet.entity.PastPet;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.entity.PetAction;
import com.dool.domain.pet.entity.PetLog;
import com.dool.domain.pet.event.PetLeveledUpEvent;
import com.dool.domain.pet.repository.PastPetRepository;
import com.dool.domain.pet.repository.PetLogRepository;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@Transactional
@RecordApplicationEvents
class PetCareApiTest {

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
    private PetLogRepository petLogRepository;

    @Autowired
    private PastPetRepository pastPetRepository;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private ApplicationEvents events;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Pet pet;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        minji = newUser();
        junho = newUser();
        connect(minji, junho);
        Couple couple = coupleRepository.findByMember(minji.getId()).orElseThrow();
        pet = petRepository.findByCoupleId(couple.getId()).orElseThrow();
    }

    // ---------- 쓰다듬기 ----------

    @Test
    void 쓰다듬으면_경험치가_5_오르고_남은_횟수가_준다() throws Exception {
        growTo(2, 100, 0);

        stroke(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.level").value(2))
                .andExpect(jsonPath("$.exp").value(105))
                .andExpect(jsonPath("$.expToNext").value(700))
                .andExpect(jsonPath("$.leveledUp").value(false))
                .andExpect(jsonPath("$.strokesLeft").value(2));
        assertThat(logsOf(minji, PetAction.STROKE)).hasSize(1);
        assertThat(logsOf(minji, PetAction.STROKE).get(0).getExp()).isEqualTo(5);
    }

    @Test
    void 알도_쓰다듬을_수_있다() throws Exception {
        stroke(minji).andExpect(status().isOk()).andExpect(jsonPath("$.level").value(1)).andExpect(jsonPath("$.exp").value(5));
    }

    @Test
    void 하루_세_번까지만_쓰다듬을_수_있다() throws Exception {
        stroke(minji).andExpect(status().isOk());
        stroke(minji).andExpect(status().isOk());
        stroke(minji).andExpect(status().isOk()).andExpect(jsonPath("$.strokesLeft").value(0));

        stroke(minji)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("STROKE_LIMIT_EXCEEDED"));
        assertThat(pet.getExp()).isEqualTo(15);
    }

    @Test
    void 쓰다듬기_횟수는_사람마다_따로_센다() throws Exception {
        for (int i = 0; i < 3; i++) {
            stroke(minji).andExpect(status().isOk());
        }

        stroke(junho).andExpect(status().isOk()).andExpect(jsonPath("$.strokesLeft").value(2));
        assertThat(pet.getExp()).isEqualTo(20);
    }

    @Test
    void 경험치가_딱_차면_레벨이_오르고_경험치는_0이_된다() throws Exception {
        growTo(1, 85, 0);

        stroke(minji)
                .andExpect(jsonPath("$.level").value(2))
                .andExpect(jsonPath("$.exp").value(0))
                .andExpect(jsonPath("$.leveledUp").value(true));
    }

    @Test
    void 레벨이_오르면_남는_경험치는_다음_레벨로_넘어간다() throws Exception {
        growTo(1, 88, 0);

        stroke(minji)
                .andExpect(jsonPath("$.level").value(2))
                .andExpect(jsonPath("$.exp").value(3))
                .andExpect(jsonPath("$.expToNext").value(700));
    }

    @Test
    void 한_번_모자라면_레벨이_오르지_않는다() throws Exception {
        growTo(1, 84, 0);

        stroke(minji).andExpect(jsonPath("$.level").value(1)).andExpect(jsonPath("$.exp").value(89)).andExpect(jsonPath("$.leveledUp").value(false));
    }

    @Test
    void 레벨이_오르면_이벤트가_나가고_안_오르면_안_나간다() throws Exception {
        growTo(1, 10, 0);
        stroke(minji).andExpect(status().isOk());
        assertThat(events.stream(PetLeveledUpEvent.class).count()).isZero();

        growTo(1, 85, 0);
        stroke(minji).andExpect(status().isOk());
        List<PetLeveledUpEvent> sent = events.stream(PetLeveledUpEvent.class).toList();
        assertThat(sent).hasSize(1);
        assertThat(sent.get(0).level()).isEqualTo(2);
        assertThat(sent.get(0).petId()).isEqualTo(pet.getId());
    }

    @Test
    void 다_큰_펫은_경험치를_쌓지_않지만_횟수는_쓴다() throws Exception {
        growTo(5, 0, 0);

        stroke(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.level").value(5))
                .andExpect(jsonPath("$.exp").value(0))
                .andExpect(jsonPath("$.expToNext").value(0))
                .andExpect(jsonPath("$.leveledUp").value(false))
                .andExpect(jsonPath("$.strokesLeft").value(2));
        assertThat(logsOf(minji, PetAction.STROKE).get(0).getExp()).isZero();
    }

    // ---------- 간식 ----------

    @Test
    void 간식을_주면_경험치가_20_오르고_간식이_하나_준다() throws Exception {
        growTo(2, 100, 3);

        snack(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exp").value(120))
                .andExpect(jsonPath("$.snacks").value(2))
                .andExpect(jsonPath("$.strokesLeft").value(3));
        assertThat(logsOf(minji, PetAction.SNACK).get(0).getExp()).isEqualTo(20);
    }

    @Test
    void 간식으로_레벨이_오를_수_있다() throws Exception {
        growTo(2, 690, 1);

        snack(junho)
                .andExpect(jsonPath("$.level").value(3))
                .andExpect(jsonPath("$.exp").value(10))
                .andExpect(jsonPath("$.leveledUp").value(true))
                .andExpect(jsonPath("$.snacks").value(0));
    }

    @Test
    void 간식은_두_사람이_같이_쓴다() throws Exception {
        growTo(2, 0, 2);

        snack(minji).andExpect(jsonPath("$.snacks").value(1));
        snack(junho).andExpect(jsonPath("$.snacks").value(0));
        snack(minji).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("NO_SNACK"));
    }

    @Test
    void 간식이_없으면_줄_수_없다() throws Exception {
        growTo(2, 100, 0);

        snack(minji)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NO_SNACK"));
        assertThat(pet.getExp()).isEqualTo(100);
    }

    @Test
    void 알은_간식을_먹지_못하고_간식도_줄지_않는다() throws Exception {
        growTo(1, 0, 2);

        snack(minji)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PET_IS_EGG"));
        assertThat(pet.getSnacks()).isEqualTo(2);
        assertThat(pet.getExp()).isZero();
    }

    @Test
    void 간식은_커플이_하루_다섯_번까지_줄_수_있다() throws Exception {
        growTo(2, 0, 10);
        for (int i = 0; i < 3; i++) {
            snack(minji).andExpect(status().isOk());
        }
        snack(junho).andExpect(status().isOk()).andExpect(jsonPath("$.snackFeedsLeft").value(1));
        snack(junho).andExpect(status().isOk()).andExpect(jsonPath("$.snackFeedsLeft").value(0));

        snack(minji)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("SNACK_LIMIT_EXCEEDED"));
        assertThat(pet.getSnacks()).isEqualTo(5);
        assertThat(pet.getExp()).isEqualTo(100);
        pet(junho).andExpect(jsonPath("$.snackFeedsLeft").value(0));
    }

    @Test
    void 어제_준_간식은_오늘_제한에_넣지_않는다() throws Exception {
        growTo(2, 0, 1);
        LocalDateTime yesterday = LocalDate.now(ZoneId.of("Asia/Seoul")).atStartOfDay().minusMinutes(1);
        for (int i = 0; i < 5; i++) {
            petLogRepository.save(PetLog.of(pet, minji, PetAction.SNACK, 20, yesterday));
        }

        snack(minji).andExpect(status().isOk()).andExpect(jsonPath("$.snackFeedsLeft").value(4));
    }

    // ---------- 새 알 입양 ----------

    @Test
    void 다_큰_펫은_앨범에_남기고_새_알을_받는다() throws Exception {
        growTo(5, 0, 3);
        pet.rename("햄찌");
        pet.equipAccessory("RIBBON");

        adopt(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.level").value(1))
                .andExpect(jsonPath("$.exp").value(0))
                .andExpect(jsonPath("$.name").doesNotExist())
                .andExpect(jsonPath("$.accessory").doesNotExist())
                .andExpect(jsonPath("$.snacks").value(3))
                .andExpect(jsonPath("$.companions.length()").value(1))
                .andExpect(jsonPath("$.companions[0].name").value("햄찌"))
                .andExpect(jsonPath("$.companions[0].accessory").value("RIBBON"));
        mockMvc.perform(get("/api/mypage/pet-album").header("Authorization", bearer(junho)))
                .andExpect(jsonPath("$.currentLevel").value(1))
                .andExpect(jsonPath("$.stages[1].reachedDate").doesNotExist())
                .andExpect(jsonPath("$.pastPets.length()").value(1))
                .andExpect(jsonPath("$.pastPets[0].petName").value("햄찌"))
                .andExpect(jsonPath("$.pastPets[0].inRoom").value(true))
                .andExpect(jsonPath("$.pastPets[0].stages.length()").value(5))
                .andExpect(jsonPath("$.pastPets[0].stages[4].label").value("성체"));
    }

    @Test
    void 덜_자란_펫은_새_알을_받을_수_없고_두_번_눌러도_한_번만_된다() throws Exception {
        growTo(4, 0, 0);
        adopt(minji).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PET_NOT_GROWN"));

        growTo(5, 0, 0);
        adopt(minji).andExpect(status().isOk());
        adopt(junho).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PET_NOT_GROWN"));
    }

    @Test
    void 방이_꽉_차면_골라서_독립시켜야_새_알을_받는다() throws Exception {
        fillRoom();
        growTo(5, 0, 0);
        pet.rename("셋째");

        adopt(minji).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PET_ROOM_FULL"));
        adopt(minji, "{\"releaseId\":999999}").andExpect(status().isBadRequest());
        assertThat(pet.getLevel()).isEqualTo(5);

        Long first = pastPetRepository.findByCoupleIdAndInRoomTrueOrderByIdAsc(pet.getCouple().getId())
                .get(0).getId();
        adopt(minji, "{\"releaseId\":" + first + "}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.companions.length()").value(2))
                .andExpect(jsonPath("$.companions[0].name").value("둘째"))
                .andExpect(jsonPath("$.companions[1].name").value("셋째"));
        assertThat(pastPetRepository.findByCoupleIdOrderByIdDesc(pet.getCouple().getId())).hasSize(3);
    }

    @Test
    void 새_알은_함께_사는_펫과_다른_종이다() throws Exception {
        fillRoom();
        // 무작위라 여러 번 받아서 확인한다
        for (int i = 0; i < 30; i++) {
            growTo(5, 0, 0);
            adopt(minji, "{\"releaseCurrent\":true}").andExpect(status().isOk());

            assertThat(pastPetRepository.findByCoupleIdAndInRoomTrueOrderByIdAsc(pet.getCouple().getId()))
                    .extracting(PastPet::getSpecies)
                    .doesNotContain(pet.getSpecies());
        }
    }

    @Test
    void 방금_다_큰_펫을_독립시킬_수도_있다() throws Exception {
        fillRoom();
        growTo(5, 0, 0);
        pet.rename("셋째");

        adopt(minji, "{\"releaseCurrent\":true}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.companions[0].name").value("첫째"))
                .andExpect(jsonPath("$.companions[1].name").value("둘째"));
    }

    @Test
    void 방에_자리가_있으면_독립시키지_않는다() throws Exception {
        growTo(5, 0, 0);

        adopt(minji, "{\"releaseCurrent\":true}").andExpect(status().isBadRequest());
    }

    @Test
    void 보낸_펫이_있어도_탈퇴할_수_있다() throws Exception {
        growTo(5, 0, 0);
        adopt(minji).andExpect(status().isOk());

        mockMvc.perform(delete("/api/mypage/account")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"confirmText\":\"탈퇴합니다\"}"))
                .andExpect(status().isOk());
    }

    // ---------- 이름 ----------

    @Test
    void 알이_깬_뒤에는_이름을_지을_수_있다() throws Exception {
        growTo(2, 0, 0);

        rename(minji, "{\"name\":\"햄찌\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("햄찌"));
        pet(junho).andExpect(jsonPath("$.name").value("햄찌"));
    }

    @Test
    void 두_사람_모두_이름을_바꿀_수_있다() throws Exception {
        growTo(2, 0, 0);

        rename(minji, "{\"name\":\"햄찌\"}").andExpect(status().isOk());
        rename(junho, "{\"name\":\"둥이\"}").andExpect(jsonPath("$.name").value("둥이"));
    }

    @Test
    void 이름의_앞뒤_공백은_지운다() throws Exception {
        growTo(2, 0, 0);

        rename(minji, "{\"name\":\"  햄찌  \"}").andExpect(jsonPath("$.name").value("햄찌"));
    }

    @Test
    void 이름은_여덟_자까지다() throws Exception {
        growTo(2, 0, 0);

        rename(minji, "{\"name\":\"일이삼사오육칠팔\"}").andExpect(status().isOk());
        rename(minji, "{\"name\":\"일이삼사오육칠팔구\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        assertThat(pet.getName()).isEqualTo("일이삼사오육칠팔");
    }

    @Test
    void 빈_이름은_안_된다() throws Exception {
        growTo(2, 0, 0);

        rename(minji, "{\"name\":\"   \"}").andExpect(status().isBadRequest());
        rename(minji, "{\"name\":\"\"}").andExpect(status().isBadRequest());
        rename(minji, "{}").andExpect(status().isBadRequest());
    }

    @Test
    void 알은_이름을_지을_수_없다() throws Exception {
        rename(minji, "{\"name\":\"햄찌\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PET_IS_EGG"));
        assertThat(pet.getName()).isNull();
    }

    // ---------- 조회·권한 ----------

    @Test
    void 조회에_간식_수가_나온다() throws Exception {
        growTo(2, 0, 4);

        pet(minji).andExpect(jsonPath("$.snacks").value(4));
    }

    @Test
    void 커플이_아니면_돌볼_수_없다() throws Exception {
        User alone = newUser();

        stroke(alone).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
        snack(alone).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
        rename(alone, "{\"name\":\"햄찌\"}").andExpect(status().isNotFound());
    }

    @Test
    void 토큰_없이는_할_수_없다() throws Exception {
        mockMvc.perform(post("/api/pets/me/stroke")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/pets/me/snack")).andExpect(status().isUnauthorized());
        mockMvc.perform(patch("/api/pets/me/name").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"a\"}"))
                .andExpect(status().isUnauthorized());
    }

    // ---------- 도우미 ----------

    private User newUser() {
        return userRepository.save(User.ofSocial(Provider.KAKAO, "petcare-test-" + SEQ.incrementAndGet(), null));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private ResultActions pet(User user) throws Exception {
        return mockMvc.perform(get("/api/pets/me").header("Authorization", bearer(user)));
    }

    private ResultActions stroke(User user) throws Exception {
        return mockMvc.perform(post("/api/pets/me/stroke").header("Authorization", bearer(user)));
    }

    private ResultActions snack(User user) throws Exception {
        return mockMvc.perform(post("/api/pets/me/snack").header("Authorization", bearer(user)));
    }

    private ResultActions adopt(User user) throws Exception {
        return mockMvc.perform(post("/api/pets/me/adopt").header("Authorization", bearer(user)));
    }

    private ResultActions adopt(User user, String json) throws Exception {
        return mockMvc.perform(post("/api/pets/me/adopt")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private void fillRoom() throws Exception {
        for (String name : List.of("첫째", "둘째")) {
            growTo(5, 0, 0);
            pet.rename(name);
            adopt(minji).andExpect(status().isOk());
        }
    }

    private ResultActions rename(User user, String json) throws Exception {
        return mockMvc.perform(patch("/api/pets/me/name")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private void growTo(int level, int exp, int snacks) {
        ReflectionTestUtils.setField(pet, "level", level);
        ReflectionTestUtils.setField(pet, "exp", exp);
        ReflectionTestUtils.setField(pet, "snacks", snacks);
    }

    private List<PetLog> logsOf(User user, PetAction action) {
        return petLogRepository.findAll().stream()
                .filter(l -> l.getUser().getId().equals(user.getId()) && l.getAction() == action)
                .toList();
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
