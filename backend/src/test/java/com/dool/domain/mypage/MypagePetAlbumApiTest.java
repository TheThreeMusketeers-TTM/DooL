package com.dool.domain.mypage;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.mypage.entity.PetGrowthRecord;
import com.dool.domain.mypage.repository.PetGrowthRecordRepository;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.entity.PetAction;
import com.dool.domain.pet.entity.PetLog;
import com.dool.domain.pet.entity.PetSpecies;
import com.dool.domain.pet.repository.PetLogRepository;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.user.entity.Gender;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 1년 서재 — 펫 5단계 성장 앨범 API 테스트 (DL-84) */
@SpringBootTest
@Transactional
class MypagePetAlbumApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 27, 0, 30);

    @MockitoBean
    private Clock clock;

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
    private PetGrowthRecordRepository petGrowthRecordRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        given(clock.instant()).willReturn(NOW.atZone(SEOUL).toInstant());
        given(clock.getZone()).willReturn(SEOUL);

        minji = newUser("민지", Gender.FEMALE);
        junho = newUser("준호", Gender.MALE);
        couple = coupleRepository.save(Couple.connect(minji, junho, LocalDateTime.of(2026, 7, 1, 10, 0)));
    }

    @Test
    void 펫_5단계_성장_앨범_조회_저장된_기록과_로그_역산_함께_반영() throws Exception {
        Pet pet = Pet.egg(couple, PetSpecies.HAM, LocalDateTime.of(2026, 7, 1, 12, 0));
        pet.addExp(90);  // Lv.2 아기
        pet.addExp(700); // Lv.3 어린이
        pet.rename("햄찌");
        pet.equipAccessory("RIBBON");
        pet = petRepository.save(pet);

        // Lv.2는 과거 pet_logs 누적 경험치로 도달 날짜 역산 검증 (2026-07-05)
        petLogRepository.save(PetLog.of(pet, minji, PetAction.STROKE, 50, LocalDateTime.of(2026, 7, 3, 9, 0)));
        petLogRepository.save(PetLog.of(pet, junho, PetAction.STROKE, 40, LocalDateTime.of(2026, 7, 5, 18, 0)));

        // Lv.3은 pet_growth_records에 직접 기록된 날짜 우선 사용 검증 (2026-07-24)
        petGrowthRecordRepository.save(PetGrowthRecord.of(
                pet, 3, LocalDate.of(2026, 7, 24), "RIBBON", LocalDateTime.of(2026, 7, 24, 21, 0)));

        mockMvc.perform(get("/api/mypage/pet-album")
                        .header("Authorization", bearer(minji)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.petKind").value("HAM"))
                .andExpect(jsonPath("$.petName").value("햄찌"))
                .andExpect(jsonPath("$.currentLevel").value(3))
                .andExpect(jsonPath("$.firstMetDate").value("2026-07-01"))
                .andExpect(jsonPath("$.stages.length()").value(5))
                .andExpect(jsonPath("$.stages[0].level").value(1))
                .andExpect(jsonPath("$.stages[0].label").value("알"))
                .andExpect(jsonPath("$.stages[0].reachedDate").value("2026-07-01"))
                .andExpect(jsonPath("$.stages[1].level").value(2))
                .andExpect(jsonPath("$.stages[1].label").value("아기"))
                .andExpect(jsonPath("$.stages[1].reachedDate").value("2026-07-05"))
                .andExpect(jsonPath("$.stages[2].level").value(3))
                .andExpect(jsonPath("$.stages[2].label").value("어린이"))
                .andExpect(jsonPath("$.stages[2].reachedDate").value("2026-07-24"))
                .andExpect(jsonPath("$.stages[2].accessory").value("RIBBON"))
                .andExpect(jsonPath("$.stages[3].level").value(4))
                .andExpect(jsonPath("$.stages[3].reachedDate").doesNotExist())
                .andExpect(jsonPath("$.stages[4].level").value(5))
                .andExpect(jsonPath("$.stages[4].reachedDate").doesNotExist());
    }

    private User newUser(String nickname, Gender gender) {
        int n = SEQ.incrementAndGet();
        User u = User.ofEmail("mypage_pet_" + n + "@dool.app", "encoded");
        u.agreeTerms(false, NOW.minusYears(1));
        u.updateCharacter(nickname, gender);
        return userRepository.save(u);
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
