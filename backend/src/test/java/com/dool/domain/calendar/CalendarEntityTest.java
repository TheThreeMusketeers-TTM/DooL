package com.dool.domain.calendar;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.dool.domain.calendar.entity.CalendarCategory;
import com.dool.domain.calendar.entity.CalendarEvent;
import com.dool.domain.calendar.repository.CalendarEventRepository;
import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class CalendarEntityTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 22, 20, 0);

    @Autowired
    private EntityManager em;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private CalendarEventRepository calendarEventRepository;

    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        minji = newUser("민지", Gender.FEMALE);
        junho = newUser("준호", Gender.MALE);
        couple = coupleRepository.save(Couple.connect(minji, junho, NOW));
    }

    private User newUser(String nickname, Gender gender) {
        User user = User.ofSocial(Provider.KAKAO, "cal-entity-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, gender);
        return userRepository.save(user);
    }

    private void flushAndClear() {
        em.flush();
        em.clear();
    }

    @Test
    void 단일_일정을_저장하면_end_date는_null이고_기본색이_채워진다() {
        CalendarEvent saved = calendarEventRepository.save(CalendarEvent.of(
                couple, minji, CalendarCategory.DATE, null,
                "  파스타 데이트  ", LocalDate.of(2026, 12, 22), null, "   ", NOW));
        flushAndClear();

        CalendarEvent found = calendarEventRepository.findByIdAndCoupleId(saved.getId(), couple.getId())
                .orElseThrow();
        assertThat(found.getTitle()).isEqualTo("파스타 데이트");
        assertThat(found.getCategory()).isEqualTo(CalendarCategory.DATE);
        assertThat(found.getColorCode()).isEqualTo("#A1CE5D");
        assertThat(found.getStartDate()).isEqualTo(LocalDate.of(2026, 12, 22));
        assertThat(found.getEndDate()).isNull();
        assertThat(found.getMemo()).isNull();
        assertThat(found.getCreator().getNickname()).isEqualTo("민지");
        assertThat(found.getCreatedAt()).isEqualTo(NOW);
        assertThat(found.getUpdatedAt()).isNull();
    }

    @Test
    void 시작일과_종료일이_같으면_단일_일정으로_정규화되어_end_date가_null이_된다() {
        LocalDate day = LocalDate.of(2026, 12, 25);
        CalendarEvent saved = calendarEventRepository.save(CalendarEvent.of(
                couple, minji, CalendarCategory.ANNIVERSARY, null,
                "크리스마스", day, day, "선물 교환", NOW));
        flushAndClear();

        CalendarEvent found = calendarEventRepository.findById(saved.getId()).orElseThrow();
        assertThat(found.getEndDate()).isNull();
        assertThat(found.getMemo()).isEqualTo("선물 교환");
    }

    @Test
    void 종료일이_시작일보다_빠르면_생성할_수_없다() {
        assertThatThrownBy(() -> CalendarEvent.of(
                couple, minji, CalendarCategory.TRAVEL, null,
                "부산 여행", LocalDate.of(2026, 12, 24), LocalDate.of(2026, 12, 21), null, NOW))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void 일정을_수정하면_내용과_수정_시각이_반영된다() {
        CalendarEvent saved = calendarEventRepository.save(CalendarEvent.of(
                couple, minji, CalendarCategory.DATE, null,
                "원래 일정", LocalDate.of(2026, 12, 22), null, "초기 메모", NOW));
        flushAndClear();

        CalendarEvent loaded = calendarEventRepository.findById(saved.getId()).orElseThrow();
        loaded.update(
                CalendarCategory.TRAVEL, null, "부산 3박 4일",
                LocalDate.of(2026, 12, 21), LocalDate.of(2026, 12, 24), "숙소 예약", NOW.plusHours(2));
        flushAndClear();

        CalendarEvent updated = calendarEventRepository.findById(saved.getId()).orElseThrow();
        assertThat(updated.getCategory()).isEqualTo(CalendarCategory.TRAVEL);
        assertThat(updated.getColorCode()).isEqualTo("#64B5F6");
        assertThat(updated.getTitle()).isEqualTo("부산 3박 4일");
        assertThat(updated.getStartDate()).isEqualTo(LocalDate.of(2026, 12, 21));
        assertThat(updated.getEndDate()).isEqualTo(LocalDate.of(2026, 12, 24));
        assertThat(updated.getMemo()).isEqualTo("숙소 예약");
        assertThat(updated.getUpdatedAt()).isEqualTo(NOW.plusHours(2));
    }

    @Test
    void 개인_일정은_작성자만_수정_가능하고_공동_일정은_둘_다_수정_가능하다() {
        CalendarEvent personal = CalendarEvent.of(
                couple, junho, CalendarCategory.PERSONAL, null,
                "치과 예약", LocalDate.of(2026, 12, 22), null, null, NOW);
        CalendarEvent shared = CalendarEvent.of(
                couple, junho, CalendarCategory.DATE, null,
                "영화 데이트", LocalDate.of(2026, 12, 22), null, null, NOW);

        assertThat(personal.isEditableBy(junho.getId())).isTrue();
        assertThat(personal.isEditableBy(minji.getId())).isFalse();
        assertThat(shared.isEditableBy(junho.getId())).isTrue();
        assertThat(shared.isEditableBy(minji.getId())).isTrue();

        assertThat(CalendarCategory.PERSONAL.colorForViewer(true, personal.getColorCode())).isEqualTo("#F5C451");
        assertThat(CalendarCategory.PERSONAL.colorForViewer(false, personal.getColorCode())).isEqualTo("#FF9E7D");
    }

    @Test
    void 월간_범위_조회는_월_경계를_넘는_연속_일정도_포함하고_다른_커플_일정은_제외한다() {
        // 12월 이전 완료 (제외)
        calendarEventRepository.save(CalendarEvent.of(
                couple, minji, CalendarCategory.DATE, null,
                "11월 일정", LocalDate.of(2026, 11, 28), LocalDate.of(2026, 11, 30), null, NOW));
        // 11월 말 ~ 12월 초 (포함)
        calendarEventRepository.save(CalendarEvent.of(
                couple, minji, CalendarCategory.TRAVEL, null,
                "월초 걸침", LocalDate.of(2026, 11, 29), LocalDate.of(2026, 12, 2), null, NOW));
        // 12월 단일 (포함)
        calendarEventRepository.save(CalendarEvent.of(
                couple, junho, CalendarCategory.PERSONAL, null,
                "12월 단일", LocalDate.of(2026, 12, 15), null, null, NOW));
        // 12월 말 ~ 1월 초 (포함)
        calendarEventRepository.save(CalendarEvent.of(
                couple, junho, CalendarCategory.ANNIVERSARY, null,
                "연말 호캉스", LocalDate.of(2026, 12, 31), LocalDate.of(2027, 1, 3), null, NOW));
        // 1월 이후 시작 (제외)
        calendarEventRepository.save(CalendarEvent.of(
                couple, minji, CalendarCategory.ETC, null,
                "1월 일정", LocalDate.of(2027, 1, 5), null, null, NOW));

        // 다른 커플의 12월 일정 (제외)
        User a = newUser("가", Gender.FEMALE);
        User b = newUser("나", Gender.MALE);
        Couple other = coupleRepository.save(Couple.connect(a, b, NOW));
        calendarEventRepository.save(CalendarEvent.of(
                other, a, CalendarCategory.DATE, null,
                "남의 일정", LocalDate.of(2026, 12, 15), null, null, NOW));
        flushAndClear();

        List<CalendarEvent> decEvents = calendarEventRepository.findAllOverlappingRange(
                couple.getId(), LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31));
        assertThat(decEvents).extracting(CalendarEvent::getTitle)
                .containsExactly("월초 걸침", "12월 단일", "연말 호캉스");

        List<CalendarEvent> janEvents = calendarEventRepository.findAllOverlappingRange(
                couple.getId(), LocalDate.of(2027, 1, 1), LocalDate.of(2027, 1, 31));
        assertThat(janEvents).extracting(CalendarEvent::getTitle)
                .containsExactly("연말 호캉스", "1월 일정");
    }
}
