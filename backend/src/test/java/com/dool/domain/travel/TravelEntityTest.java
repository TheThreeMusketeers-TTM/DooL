package com.dool.domain.travel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.entity.TravelPhoto;
import com.dool.domain.travel.entity.TravelRegion;
import com.dool.domain.travel.entity.TravelRegionCover;
import com.dool.domain.travel.repository.TravelLogRepository;
import com.dool.domain.travel.repository.TravelPhotoRepository;
import com.dool.domain.travel.repository.TravelRegionCoverRepository;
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
class TravelEntityTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 23, 22, 0);
    private static final String PHOTO_1 = "/files/images/2026/12/11111111-1111-1111-1111-111111111111.jpg";
    private static final String PHOTO_2 = "/files/images/2026/12/22222222-2222-2222-2222-222222222222.png";
    private static final String PHOTO_3 = "/files/images/2026/12/33333333-3333-3333-3333-333333333333.webp";

    @Autowired
    private EntityManager em;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private TravelLogRepository travelLogRepository;

    @Autowired
    private TravelPhotoRepository travelPhotoRepository;

    @Autowired
    private TravelRegionCoverRepository travelRegionCoverRepository;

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
        User user = User.ofSocial(Provider.KAKAO, "travel-entity-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, gender);
        return userRepository.save(user);
    }

    private void flushAndClear() {
        em.flush();
        em.clear();
    }

    @Test
    void 지역_목록은_울릉도와_독도를_포함한_총_19개이다() {
        assertThat(TravelRegion.values()).hasSize(19);
        assertThat(TravelRegion.values()).contains(TravelRegion.SEOUL, TravelRegion.JEJU, TravelRegion.ULLEUNG, TravelRegion.DOKDO);
    }

    @Test
    void 당일치기_여행_기록과_다중_사진을_저장하면_순서대로_조회되고_종료일은_null이다() {
        String longDiary = "성수동 팝업스토어 돌고 서울숲 노을 산책!\n".repeat(40);
        TravelLog saved = travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.SEOUL,
                LocalDate.of(2026, 12, 14), null,
                "  " + longDiary + "  ",
                List.of(PHOTO_1, PHOTO_2),
                NOW));
        flushAndClear();

        TravelLog found = travelLogRepository.findByIdAndCoupleId(saved.getId(), couple.getId()).orElseThrow();
        assertThat(found.getRegion()).isEqualTo(TravelRegion.SEOUL);
        assertThat(found.getVisitDate()).isEqualTo(LocalDate.of(2026, 12, 14));
        assertThat(found.getVisitEndDate()).isNull();
        assertThat(found.getContent()).isEqualTo(longDiary.trim());
        assertThat(found.getCreator().getNickname()).isEqualTo("민지");
        assertThat(found.getCreatedAt()).isEqualTo(NOW);
        assertThat(found.getUpdatedAt()).isNull();
        assertThat(found.getPhotos()).hasSize(2);
        assertThat(found.getPhotos().get(0).getPhotoUrl()).isEqualTo(PHOTO_1);
        assertThat(found.getPhotos().get(0).getSortOrder()).isEqualTo(0);
        assertThat(found.getPhotos().get(1).getPhotoUrl()).isEqualTo(PHOTO_2);
        assertThat(found.getPhotos().get(1).getSortOrder()).isEqualTo(1);
    }

    @Test
    void 시작일과_종료일이_같으면_당일치기로_정규화되고_연박이면_종료일이_저장된다() {
        LocalDate start = LocalDate.of(2026, 11, 15);
        TravelLog sameDay = travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.BUSAN, start, start, "당일치기 부산", List.of(), NOW));
        TravelLog multiNight = travelLogRepository.save(TravelLog.of(
                couple, junho, TravelRegion.BUSAN, start, start.plusDays(2), "2박 3일 부산 여행", List.of(PHOTO_1), NOW));
        flushAndClear();

        assertThat(travelLogRepository.findById(sameDay.getId()).orElseThrow().getVisitEndDate()).isNull();
        assertThat(travelLogRepository.findById(multiNight.getId()).orElseThrow().getVisitEndDate())
                .isEqualTo(LocalDate.of(2026, 11, 17));
    }

    @Test
    void 유효하지_않은_입력은_여행_기록을_생성할_수_없다() {
        LocalDate day = LocalDate.of(2026, 12, 10);

        // 종료일이 시작일보다 빠름
        assertThatThrownBy(() -> TravelLog.of(
                couple, minji, TravelRegion.JEJU, day, day.minusDays(1), "제주", List.of(), NOW))
                .isInstanceOf(IllegalArgumentException.class);

        // 일기와 사진 모두 없음
        assertThatThrownBy(() -> TravelLog.of(
                couple, minji, TravelRegion.JEJU, day, null, "   ", List.of(), NOW))
                .isInstanceOf(IllegalArgumentException.class);

        // 일기 2000자 초과
        assertThatThrownBy(() -> TravelLog.of(
                couple, minji, TravelRegion.JEJU, day, null, "가".repeat(2001), List.of(), NOW))
                .isInstanceOf(IllegalArgumentException.class);

        // 사진 10장 초과
        List<String> elevenPhotos = java.util.Collections.nCopies(11, PHOTO_1);
        assertThatThrownBy(() -> TravelLog.of(
                couple, minji, TravelRegion.JEJU, day, null, null, elevenPhotos, NOW))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void 수정_시_유지된_사진은_id를_보존하고_순서를_바꾸며_제거된_사진은_삭제된다() {
        TravelLog saved = travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.GANGWON,
                LocalDate.of(2026, 10, 18), null, "강릉 바다",
                List.of(PHOTO_1, PHOTO_2), NOW));
        flushAndClear();

        List<TravelPhoto> beforePhotos = travelPhotoRepository.findAllByTravelLogIdOrderBySortOrderAscIdAsc(saved.getId());
        Long photo2OriginalId = beforePhotos.get(1).getId();

        TravelLog loaded = travelLogRepository.findByIdAndCoupleId(saved.getId(), couple.getId()).orElseThrow();
        // PHOTO_1 제거, PHOTO_2를 0번으로 이동, PHOTO_3을 1번으로 추가
        loaded.update(
                TravelRegion.ULLEUNG,
                LocalDate.of(2026, 10, 18),
                LocalDate.of(2026, 10, 20),
                "울릉도 2박 3일로 수정!",
                List.of(PHOTO_2, PHOTO_3),
                NOW.plusHours(3));
        flushAndClear();

        TravelLog updated = travelLogRepository.findByIdAndCoupleId(saved.getId(), couple.getId()).orElseThrow();
        assertThat(updated.getRegion()).isEqualTo(TravelRegion.ULLEUNG);
        assertThat(updated.getVisitEndDate()).isEqualTo(LocalDate.of(2026, 10, 20));
        assertThat(updated.getContent()).isEqualTo("울릉도 2박 3일로 수정!");
        assertThat(updated.getUpdatedAt()).isEqualTo(NOW.plusHours(3));

        List<TravelPhoto> afterPhotos = travelPhotoRepository.findAllByTravelLogIdOrderBySortOrderAscIdAsc(saved.getId());
        assertThat(afterPhotos).hasSize(2);
        assertThat(afterPhotos.get(0).getId()).isEqualTo(photo2OriginalId);
        assertThat(afterPhotos.get(0).getPhotoUrl()).isEqualTo(PHOTO_2);
        assertThat(afterPhotos.get(0).getSortOrder()).isEqualTo(0);
        assertThat(afterPhotos.get(1).getPhotoUrl()).isEqualTo(PHOTO_3);
        assertThat(afterPhotos.get(1).getSortOrder()).isEqualTo(1);
    }

    @Test
    void 여행_기록을_삭제하면_첨부된_사진도_함께_삭제된다() {
        TravelLog saved = travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.DOKDO,
                LocalDate.of(2026, 8, 15), null, "독도 입도 성공!",
                List.of(PHOTO_1, PHOTO_2), NOW));
        flushAndClear();

        travelLogRepository.deleteById(saved.getId());
        flushAndClear();

        assertThat(travelLogRepository.findById(saved.getId())).isEmpty();
        assertThat(travelPhotoRepository.findAllByTravelLogIdOrderBySortOrderAscIdAsc(saved.getId())).isEmpty();
    }

    @Test
    void 여행_기록은_작성자_본인만_수정_삭제할_수_있다() {
        TravelLog minjiLog = TravelLog.of(
                couple, minji, TravelRegion.SEOUL,
                LocalDate.of(2026, 12, 1), null, "민지가 쓴 일기", List.of(), NOW);

        assertThat(minjiLog.isEditableBy(minji.getId())).isTrue();
        assertThat(minjiLog.isEditableBy(junho.getId())).isFalse();
    }

    @Test
    void 커플별_지역별_조회는_방문일_최신순으로_정렬되고_다른_커플_기록은_제외된다() {
        User other1 = newUser("철수", Gender.MALE);
        User other2 = newUser("영희", Gender.FEMALE);
        Couple otherCouple = coupleRepository.save(Couple.connect(other1, other2, NOW));

        travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.SEOUL, LocalDate.of(2026, 5, 1), null, "봄 서울", List.of(), NOW));
        travelLogRepository.save(TravelLog.of(
                couple, junho, TravelRegion.SEOUL, LocalDate.of(2026, 12, 1), null, "겨울 서울", List.of(PHOTO_1), NOW));
        travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.BUSAN, LocalDate.of(2026, 10, 1), null, "가을 부산", List.of(), NOW));
        travelLogRepository.save(TravelLog.of(
                otherCouple, other1, TravelRegion.SEOUL, LocalDate.of(2026, 12, 20), null, "남의 커플", List.of(), NOW));
        flushAndClear();

        List<TravelLog> allMine = travelLogRepository.findAllByCoupleId(couple.getId());
        assertThat(allMine).extracting(TravelLog::getContent)
                .containsExactly("겨울 서울", "가을 부산", "봄 서울");

        List<TravelLog> seoulOnly = travelLogRepository.findAllByCoupleIdAndRegion(couple.getId(), TravelRegion.SEOUL);
        assertThat(seoulOnly).extracting(TravelLog::getContent)
                .containsExactly("겨울 서울", "봄 서울");
    }

    @Test
    void 지역_대표_사진을_저장하고_변경하면_커플과_지역당_1건으로_유지된다() {
        TravelLog saved = travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.SEOUL,
                LocalDate.of(2026, 12, 14), null, "서울 여행",
                List.of(PHOTO_1, PHOTO_2), NOW));
        flushAndClear();

        List<TravelPhoto> photos = travelPhotoRepository.findAllByTravelLogIdOrderBySortOrderAscIdAsc(saved.getId());
        TravelRegionCover cover = travelRegionCoverRepository.save(
                TravelRegionCover.of(couple, TravelRegion.SEOUL, photos.get(0), NOW));
        flushAndClear();

        TravelRegionCover found = travelRegionCoverRepository.findByCoupleIdAndRegion(couple.getId(), TravelRegion.SEOUL)
                .orElseThrow();
        assertThat(found.getId()).isEqualTo(cover.getId());
        assertThat(found.getPhoto().getId()).isEqualTo(photos.get(0).getId());
        assertThat(found.getPhoto().getPhotoUrl()).isEqualTo(PHOTO_1);

        TravelPhoto secondPhoto = travelPhotoRepository.findByIdAndCoupleId(photos.get(1).getId(), couple.getId())
                .orElseThrow();
        found.changePhoto(secondPhoto, NOW.plusHours(1));
        flushAndClear();

        TravelRegionCover updated = travelRegionCoverRepository.findByCoupleIdAndRegion(couple.getId(), TravelRegion.SEOUL)
                .orElseThrow();
        assertThat(updated.getPhoto().getId()).isEqualTo(photos.get(1).getId());
        assertThat(updated.getUpdatedAt()).isEqualTo(NOW.plusHours(1));
        assertThat(travelRegionCoverRepository.findAllByCoupleId(couple.getId())).hasSize(1);
    }

    @Test
    void willKeepPhoto는_수정_후_사진이_유지되는지_정확히_판별한다() {
        TravelLog saved = travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.BUSAN,
                LocalDate.of(2026, 11, 15), null, "부산",
                List.of(PHOTO_1, PHOTO_2), NOW));
        flushAndClear();

        TravelLog loaded = travelLogRepository.findByIdAndCoupleId(saved.getId(), couple.getId()).orElseThrow();
        Long photo1Id = loaded.getPhotos().get(0).getId();
        Long photo2Id = loaded.getPhotos().get(1).getId();

        assertThat(loaded.willKeepPhoto(photo2Id, List.of(PHOTO_2, PHOTO_3))).isTrue();
        assertThat(loaded.willKeepPhoto(photo1Id, List.of(PHOTO_2, PHOTO_3))).isFalse();
        assertThat(loaded.willKeepPhoto(photo1Id, List.of())).isFalse();
    }
}
