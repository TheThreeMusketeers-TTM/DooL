package com.dool.domain.mypage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.mypage.entity.PetGrowthRecord;
import com.dool.domain.mypage.entity.QnaBookCover;
import com.dool.domain.mypage.repository.PetGrowthRecordRepository;
import com.dool.domain.mypage.repository.QnaBookCoverRepository;
import com.dool.domain.pet.entity.Pet;
import com.dool.domain.pet.entity.PetSpecies;
import com.dool.domain.pet.event.PetLeveledUpEvent;
import com.dool.domain.pet.repository.PetRepository;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

/** 마이페이지 DB 엔티티(qna_book_covers, pet_growth_records) 및 레벨업 기록 리스너 검증 (DL-84) */
@SpringBootTest
@Transactional
class MypageEntityTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 27, 0, 15);

    @MockitoBean
    private Clock clock;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private QnaBookCoverRepository qnaBookCoverRepository;

    @Autowired
    private PetGrowthRecordRepository petGrowthRecordRepository;

    @Autowired
    private ApplicationEventPublisher eventPublisher;

    private Couple couple;
    private Pet pet;

    @BeforeEach
    void setUp() {
        given(clock.instant()).willReturn(NOW.atZone(SEOUL).toInstant());
        given(clock.getZone()).willReturn(SEOUL);

        User u1 = newUser("민지", Gender.FEMALE);
        User u2 = newUser("준호", Gender.MALE);
        couple = coupleRepository.save(Couple.connect(u1, u2, NOW.minusDays(30)));
        pet = petRepository.save(Pet.egg(couple, PetSpecies.HAM, NOW.minusDays(30)));
    }

    @Test
    void 책_표지_저장_수정_및_커플별_연도_중복_방지() {
        QnaBookCover cover = qnaBookCoverRepository.saveAndFlush(QnaBookCover.of(
                couple, 2026, "2026 우리의 문답", "함께 써 내려가는 해", "lavender", "heart", null, NOW));

        assertThat(cover.getId()).isNotNull();
        assertThat(qnaBookCoverRepository.findByCoupleIdAndBookYear(couple.getId(), 2026)).isPresent();

        cover.update("우리의 2026", "행복한 기억들", "rose", "star", "/files/images/2026/12/a.jpg", NOW.plusMinutes(5));
        qnaBookCoverRepository.flush();

        QnaBookCover reloaded = qnaBookCoverRepository.findByCoupleIdAndBookYear(couple.getId(), 2026).orElseThrow();
        assertThat(reloaded.getTitle()).isEqualTo("우리의 2026");
        assertThat(reloaded.getPaletteKey()).isEqualTo("rose");
        assertThat(reloaded.getStickerKey()).isEqualTo("star");

        // 같은 커플 + 같은 연도 중복 저장 시 유니크 제약 위반
        assertThatThrownBy(() -> qnaBookCoverRepository.saveAndFlush(QnaBookCover.of(
                couple, 2026, "중복", null, "sky", null, null, NOW)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void 펫_레벨업_이벤트_수신_시_도달_날짜를_자동_기록하고_중복은_무시한다() {
        pet.equipAccessory("RIBBON");
        petRepository.flush();

        eventPublisher.publishEvent(new PetLeveledUpEvent(couple.getId(), couple.getUser1().getId(), pet.getId(), 3));
        petGrowthRecordRepository.flush();

        List<PetGrowthRecord> records = petGrowthRecordRepository.findByPetIdOrderByLevelAsc(pet.getId());
        assertThat(records).hasSize(2);
        assertThat(records).extracting(PetGrowthRecord::getLevel).containsExactly(2, 3);
        assertThat(records).extracting(PetGrowthRecord::getReachedDate)
                .containsOnly(LocalDate.of(2026, 12, 27));
        assertThat(records.get(1).getAccessory()).isEqualTo("RIBBON");

        // 같은 레벨 이벤트가 다시 와도 중복 저장하지 않음
        eventPublisher.publishEvent(new PetLeveledUpEvent(couple.getId(), couple.getUser1().getId(), pet.getId(), 3));
        petGrowthRecordRepository.flush();
        assertThat(petGrowthRecordRepository.findByPetIdOrderByLevelAsc(pet.getId())).hasSize(2);
    }

    private User newUser(String nickname, Gender gender) {
        int n = SEQ.incrementAndGet();
        User u = User.ofEmail("mypage_entity_" + n + "@dool.app", "encoded");
        u.agreeTerms(false, NOW.minusDays(40));
        u.updateCharacter(nickname, gender);
        return userRepository.save(u);
    }
}
