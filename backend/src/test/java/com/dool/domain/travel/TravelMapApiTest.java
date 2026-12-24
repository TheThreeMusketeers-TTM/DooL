package com.dool.domain.travel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.entity.TravelPhoto;
import com.dool.domain.travel.entity.TravelRegion;
import com.dool.domain.travel.entity.TravelRegionCover;
import com.dool.domain.travel.repository.TravelLogRepository;
import com.dool.domain.travel.repository.TravelRegionCoverRepository;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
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
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 전국 여행 지도 요약·달성률·스탬프 도감·지역 대표 사진 API (DL-67) */
@SpringBootTest
@Transactional
class TravelMapApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 24, 1, 30);
    private static final String IMAGE_1 = "/files/images/2026/12/11111111-1111-1111-1111-111111111111.jpg";
    private static final String IMAGE_2 = "/files/images/2026/12/22222222-2222-2222-2222-222222222222.png";
    private static final String IMAGE_3 = "/files/images/2026/12/33333333-3333-3333-3333-333333333333.webp";

    @MockitoBean
    private Clock clock;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private TravelLogRepository travelLogRepository;

    @Autowired
    private TravelRegionCoverRepository travelRegionCoverRepository;

    @Autowired
    private JwtProvider jwtProvider;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        setNow(NOW);
        minji = newUser("민지", Gender.FEMALE);
        junho = newUser("준호", Gender.MALE);
        couple = coupleRepository.save(Couple.connect(minji, junho, NOW.minusDays(30)));
    }

    // ---------- 전국 지도 요약 & 달성률 (GET /api/travel/map) ----------

    @Test
    void 방문_기록이_없는_초기_상태에서는_19개_지역이_미방문이고_달성률은_0퍼센트다() throws Exception {
        getMap(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visitedCount").value(0))
                .andExpect(jsonPath("$.totalCount").value(19))
                .andExpect(jsonPath("$.progressPercent").value(0))
                .andExpect(jsonPath("$.rankLabel").value("첫 발자취 대기 중"))
                .andExpect(jsonPath("$.regions.length()").value(19))
                .andExpect(jsonPath("$.regions[0].region").value("SEOUL"))
                .andExpect(jsonPath("$.regions[0].visited").value(false))
                .andExpect(jsonPath("$.regions[0].visitCount").value(0))
                .andExpect(jsonPath("$.regions[0].grassLevel").value(0))
                .andExpect(jsonPath("$.regions[0].coverPhotoUrl").doesNotExist())
                .andExpect(jsonPath("$.regions[17].region").value("ULLEUNG"))
                .andExpect(jsonPath("$.regions[18].region").value("DOKDO"));
    }

    @Test
    void 지역별_방문_횟수에_따라_5단계_잔디_레벨과_달성률과_자동_폴백_대표_사진이_계산된다() throws Exception {
        // 서울 10회 (Lv.4)
        for (int i = 0; i < 10; i++) {
            travelLogRepository.save(TravelLog.of(
                    couple, i % 2 == 0 ? minji : junho, TravelRegion.SEOUL,
                    LocalDate.of(2026, 1, 1).plusMonths(i), null,
                    "서울 방문 " + (i + 1),
                    i == 9 ? List.of(IMAGE_1, IMAGE_2) : List.of(),
                    NOW));
        }
        // 부산 6회 (Lv.3)
        for (int i = 0; i < 6; i++) {
            travelLogRepository.save(TravelLog.of(
                    couple, junho, TravelRegion.BUSAN,
                    LocalDate.of(2026, 2, 1).plusDays(i * 10L), null,
                    "부산 방문 " + (i + 1),
                    List.of(IMAGE_2),
                    NOW));
        }
        // 강원 3회 (Lv.2)
        for (int i = 0; i < 3; i++) {
            travelLogRepository.save(TravelLog.of(
                    couple, minji, TravelRegion.GANGWON,
                    LocalDate.of(2026, 3, 1).plusDays(i * 5L), null,
                    "강원 방문 " + (i + 1),
                    List.of(),
                    NOW));
        }
        // 울릉도 1회 (Lv.1, 사진 있음)
        travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.ULLEUNG,
                LocalDate.of(2026, 8, 14), LocalDate.of(2026, 8, 16),
                "울릉도 2박 3일", List.of(IMAGE_3), NOW));
        // 독도 1회 (Lv.1, 사진 없이 일기만)
        travelLogRepository.save(TravelLog.of(
                couple, junho, TravelRegion.DOKDO,
                LocalDate.of(2026, 8, 15), null,
                "독도 입도!", List.of(), NOW));

        // 다른 커플의 제주 기록은 집계에 포함되면 안 됨
        User other1 = newUser("철수", Gender.MALE);
        User other2 = newUser("영희", Gender.FEMALE);
        Couple otherCouple = coupleRepository.save(Couple.connect(other1, other2, NOW));
        travelLogRepository.save(TravelLog.of(
                otherCouple, other1, TravelRegion.JEJU,
                LocalDate.of(2026, 12, 1), null, "남의 제주", List.of(IMAGE_1), NOW));

        // 5 / 19 = 26.31... -> 26% ("발자취 수집가")
        getMap(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visitedCount").value(5))
                .andExpect(jsonPath("$.totalCount").value(19))
                .andExpect(jsonPath("$.progressPercent").value(26))
                .andExpect(jsonPath("$.rankLabel").value("발자취 수집가"))
                // 서울 (index 0): 10회, Lv.4, 최신 기록 사진 IMAGE_1 자동 폴백
                .andExpect(jsonPath("$.regions[0].region").value("SEOUL"))
                .andExpect(jsonPath("$.regions[0].visited").value(true))
                .andExpect(jsonPath("$.regions[0].visitCount").value(10))
                .andExpect(jsonPath("$.regions[0].grassLevel").value(4))
                .andExpect(jsonPath("$.regions[0].firstVisitedDate").value("2026-01-01"))
                .andExpect(jsonPath("$.regions[0].latestVisitedDate").value("2026-10-01"))
                .andExpect(jsonPath("$.regions[0].photoCount").value(2))
                .andExpect(jsonPath("$.regions[0].coverPhotoUrl").value(IMAGE_1))
                .andExpect(jsonPath("$.regions[0].customCover").value(false))
                .andExpect(jsonPath("$.regions[0].latestLog.content").value("서울 방문 10"))
                .andExpect(jsonPath("$.regions[0].latestLog.editable").value(false)) // 9번은 준호 작성
                // 강원 (index 3): 3회, Lv.2, 사진 없음
                .andExpect(jsonPath("$.regions[3].region").value("GANGWON"))
                .andExpect(jsonPath("$.regions[3].visitCount").value(3))
                .andExpect(jsonPath("$.regions[3].grassLevel").value(2))
                .andExpect(jsonPath("$.regions[3].coverPhotoUrl").doesNotExist())
                // 부산 (index 15): 6회, Lv.3
                .andExpect(jsonPath("$.regions[15].region").value("BUSAN"))
                .andExpect(jsonPath("$.regions[15].visitCount").value(6))
                .andExpect(jsonPath("$.regions[15].grassLevel").value(3))
                // 제주 (index 16): 다른 커플 기록 무시되어 미방문
                .andExpect(jsonPath("$.regions[16].region").value("JEJU"))
                .andExpect(jsonPath("$.regions[16].visited").value(false))
                // 울릉 (index 17): 1회, Lv.1
                .andExpect(jsonPath("$.regions[17].region").value("ULLEUNG"))
                .andExpect(jsonPath("$.regions[17].grassLevel").value(1))
                .andExpect(jsonPath("$.regions[17].coverPhotoUrl").value(IMAGE_3))
                // 독도 (index 18): 1회, Lv.1, 사진 없음
                .andExpect(jsonPath("$.regions[18].region").value("DOKDO"))
                .andExpect(jsonPath("$.regions[18].visited").value(true))
                .andExpect(jsonPath("$.regions[18].grassLevel").value(1))
                .andExpect(jsonPath("$.regions[18].coverPhotoUrl").doesNotExist());
    }

    @Test
    void 직접_지정한_대표_사진이_있으면_지도의_coverPhotoUrl만_바뀌고_latestLog_원본_사진은_유지된다() throws Exception {
        TravelLog older = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, minji, TravelRegion.SEOUL,
                LocalDate.of(2026, 5, 1), null, "봄 서울", List.of(IMAGE_1), NOW));
        travelLogRepository.saveAndFlush(TravelLog.of(
                couple, junho, TravelRegion.SEOUL,
                LocalDate.of(2026, 12, 1), null, "겨울 서울", List.of(IMAGE_2), NOW));

        TravelPhoto olderPhoto = older.getPhotos().get(0);
        travelRegionCoverRepository.saveAndFlush(
                TravelRegionCover.of(couple, TravelRegion.SEOUL, olderPhoto, NOW));

        getMap(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.regions[0].coverPhotoId").value(olderPhoto.getId()))
                .andExpect(jsonPath("$.regions[0].coverPhotoUrl").value(IMAGE_1))
                .andExpect(jsonPath("$.regions[0].customCover").value(true))
                // 최신 기록(겨울 서울)의 원본 사진은 IMAGE_2 그대로 유지
                .andExpect(jsonPath("$.regions[0].latestLog.content").value("겨울 서울"))
                .andExpect(jsonPath("$.regions[0].latestLog.photos[0].photoUrl").value(IMAGE_2));
    }

    // ---------- 스탬프 도감 (GET /api/travel/stamps) ----------

    @Test
    void 스탬프_도감은_19개_지역의_획득_여부와_최초_방문일과_대표_사진을_반환한다() throws Exception {
        travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.JEJU,
                LocalDate.of(2026, 4, 10), null, "첫 제주", List.of(IMAGE_1), NOW));
        travelLogRepository.save(TravelLog.of(
                couple, junho, TravelRegion.JEJU,
                LocalDate.of(2026, 9, 20), null, "두 번째 제주", List.of(IMAGE_2), NOW));

        getStamps(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visitedCount").value(1))
                .andExpect(jsonPath("$.totalCount").value(19))
                .andExpect(jsonPath("$.progressPercent").value(5))
                .andExpect(jsonPath("$.rankLabel").value("설레는 첫 여행"))
                .andExpect(jsonPath("$.stamps.length()").value(19))
                // 서울 (index 0): 미획득
                .andExpect(jsonPath("$.stamps[0].region").value("SEOUL"))
                .andExpect(jsonPath("$.stamps[0].acquired").value(false))
                .andExpect(jsonPath("$.stamps[0].visitCount").value(0))
                .andExpect(jsonPath("$.stamps[0].firstVisitedDate").doesNotExist())
                // 제주 (index 16): 획득
                .andExpect(jsonPath("$.stamps[16].region").value("JEJU"))
                .andExpect(jsonPath("$.stamps[16].acquired").value(true))
                .andExpect(jsonPath("$.stamps[16].visitCount").value(2))
                .andExpect(jsonPath("$.stamps[16].grassLevel").value(1))
                .andExpect(jsonPath("$.stamps[16].firstVisitedDate").value("2026-04-10"))
                .andExpect(jsonPath("$.stamps[16].latestVisitedDate").value("2026-09-20"))
                .andExpect(jsonPath("$.stamps[16].coverPhotoUrl").value(IMAGE_2));
    }

    @Test
    void 커플_미연결_또는_미인증_사용자는_지도와_스탬프를_조회할_수_없다() throws Exception {
        User solo = newUser("솔로", Gender.FEMALE);

        getMap(solo)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
        getStamps(solo)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));

        mockMvc.perform(get("/api/travel/map"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    // ---------- 지역 대표 사진 변경 (PUT /api/travel/regions/{region}/cover) ----------

    @Test
    void 커플_누구나_해당_지역_사진으로_대표_사진을_지정하고_교체할_수_있다() throws Exception {
        TravelLog minjiLog = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, minji, TravelRegion.SEOUL,
                LocalDate.of(2026, 5, 1), null, "봄 서울", List.of(IMAGE_1, IMAGE_2), NOW));
        TravelLog junhoLog = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, junho, TravelRegion.SEOUL,
                LocalDate.of(2026, 12, 1), null, "겨울 서울", List.of(IMAGE_3), NOW));

        Long firstPhotoId = minjiLog.getPhotos().get(0).getId();
        Long secondPhotoId = minjiLog.getPhotos().get(1).getId();

        // 파트너(준호)가 민지가 올린 사진으로 대표 사진 지정 가능
        updateCover(junho, "seoul", firstPhotoId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.region").value("SEOUL"))
                .andExpect(jsonPath("$.photoId").value(firstPhotoId))
                .andExpect(jsonPath("$.photoUrl").value(IMAGE_1))
                .andExpect(jsonPath("$.updatedAt").value("2026-12-24T01:30:00"));

        // 지도와 스탬프 모두 지정된 대표 사진 반영, latestLog 원본 사진은 그대로 IMAGE_3
        getMap(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.regions[0].coverPhotoId").value(firstPhotoId))
                .andExpect(jsonPath("$.regions[0].coverPhotoUrl").value(IMAGE_1))
                .andExpect(jsonPath("$.regions[0].customCover").value(true))
                .andExpect(jsonPath("$.regions[0].latestLog.id").value(junhoLog.getId()))
                .andExpect(jsonPath("$.regions[0].latestLog.photos[0].photoUrl").value(IMAGE_3));

        getStamps(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stamps[0].coverPhotoUrl").value(IMAGE_1));

        // 민지가 같은 지역의 다른 사진으로 교체 -> 기존 행이 갱신되어 1건 유지
        setNow(NOW.plusHours(1));
        updateCover(minji, "SEOUL", secondPhotoId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.photoId").value(secondPhotoId))
                .andExpect(jsonPath("$.photoUrl").value(IMAGE_2))
                .andExpect(jsonPath("$.updatedAt").value("2026-12-24T02:30:00"));

        assertThat(travelRegionCoverRepository.findAllByCoupleId(couple.getId())).hasSize(1);
    }

    @Test
    void 대표_사진이_속한_여행_기록을_삭제하면_대표_사진이_자동_정리되고_남은_최신_사진으로_폴백된다() throws Exception {
        TravelLog older = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, minji, TravelRegion.BUSAN,
                LocalDate.of(2026, 5, 1), null, "봄 부산", List.of(IMAGE_1), NOW));
        TravelLog latest = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, junho, TravelRegion.BUSAN,
                LocalDate.of(2026, 11, 15), null, "가을 부산", List.of(IMAGE_2), NOW));

        Long olderPhotoId = older.getPhotos().get(0).getId();
        updateCover(minji, "BUSAN", olderPhotoId).andExpect(status().isOk());

        // 대표 사진이 속한 older 기록 삭제 -> FK 에러 없이 삭제되어야 함
        mockMvc.perform(delete("/api/travel/logs/{logId}", older.getId())
                        .header("Authorization", bearer(minji)))
                .andExpect(status().isNoContent());

        // 남은 최신 기록(latest)의 사진으로 자동 폴백
        getMap(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.regions[15].visitCount").value(1))
                .andExpect(jsonPath("$.regions[15].coverPhotoId").value(latest.getPhotos().get(0).getId()))
                .andExpect(jsonPath("$.regions[15].coverPhotoUrl").value(IMAGE_2))
                .andExpect(jsonPath("$.regions[15].customCover").value(false));
    }

    @Test
    void 여행_기록_수정_시_대표_사진을_유지하면_보존되고_제거하거나_지역을_옮기면_자동_정리된다() throws Exception {
        TravelLog log = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, minji, TravelRegion.GANGWON,
                LocalDate.of(2026, 10, 18), null, "강릉", List.of(IMAGE_1, IMAGE_2), NOW));
        Long secondPhotoId = log.getPhotos().get(1).getId();
        updateCover(minji, "GANGWON", secondPhotoId).andExpect(status().isOk());

        // 1) 대표 사진(IMAGE_2)은 유지한 채 순서만 바꾸고 일기 수정 -> 커스텀 대표 사진 그대로 유지!
        mockMvc.perform(patch("/api/travel/logs/{logId}", log.getId())
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "region": "GANGWON",
                                  "visitDate": "2026-10-18",
                                  "content": "강릉 일기 수정",
                                  "photoUrls": ["%s", "%s"]
                                }
                                """.formatted(IMAGE_2, IMAGE_1)))
                .andExpect(status().isOk());

        getMap(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.regions[3].coverPhotoId").value(secondPhotoId))
                .andExpect(jsonPath("$.regions[3].coverPhotoUrl").value(IMAGE_2))
                .andExpect(jsonPath("$.regions[3].customCover").value(true));

        // 2) 대표 사진(IMAGE_2)을 제거하고 IMAGE_1만 남김 -> FK 에러 없이 대표 사진 정리 후 IMAGE_1로 자동 폴백!
        mockMvc.perform(patch("/api/travel/logs/{logId}", log.getId())
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "region": "GANGWON",
                                  "visitDate": "2026-10-18",
                                  "content": "두 번째 사진 제거",
                                  "photoUrls": ["%s"]
                                }
                                """.formatted(IMAGE_1)))
                .andExpect(status().isOk());

        getMap(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.regions[3].coverPhotoUrl").value(IMAGE_1))
                .andExpect(jsonPath("$.regions[3].customCover").value(false));

        // 3) 다시 IMAGE_1을 대표 사진으로 지정한 뒤 기록의 지역을 ULLEUNG으로 이동 -> GANGWON 대표 사진 자동 정리!
        Long remainingPhotoId = travelLogRepository.findByIdAndCoupleId(log.getId(), couple.getId())
                .orElseThrow().getPhotos().get(0).getId();
        updateCover(minji, "GANGWON", remainingPhotoId).andExpect(status().isOk());

        mockMvc.perform(patch("/api/travel/logs/{logId}", log.getId())
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "region": "ULLEUNG",
                                  "visitDate": "2026-10-18",
                                  "content": "울릉도로 이동",
                                  "photoUrls": ["%s"]
                                }
                                """.formatted(IMAGE_1)))
                .andExpect(status().isOk());

        assertThat(travelRegionCoverRepository.findByCoupleIdAndRegion(couple.getId(), TravelRegion.GANGWON)).isEmpty();
        getMap(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.regions[3].visited").value(false))
                .andExpect(jsonPath("$.regions[17].visited").value(true))
                .andExpect(jsonPath("$.regions[17].coverPhotoUrl").value(IMAGE_1));
    }

    @Test
    void 다른_지역이나_다른_커플이나_없는_사진으로는_대표_사진을_지정할_수_없다() throws Exception {
        TravelLog busanLog = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, minji, TravelRegion.BUSAN,
                LocalDate.of(2026, 11, 15), null, "부산", List.of(IMAGE_1), NOW));

        User other1 = newUser("철수", Gender.MALE);
        User other2 = newUser("영희", Gender.FEMALE);
        Couple otherCouple = coupleRepository.save(Couple.connect(other1, other2, NOW));
        TravelLog otherSeoulLog = travelLogRepository.saveAndFlush(TravelLog.of(
                otherCouple, other1, TravelRegion.SEOUL,
                LocalDate.of(2026, 12, 1), null, "남의 서울", List.of(IMAGE_2), NOW));

        // 부산 사진을 서울 대표 사진으로 지정 시도 -> 400 TRAVEL_PHOTO_REGION_MISMATCH
        updateCover(minji, "SEOUL", busanLog.getPhotos().get(0).getId())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("TRAVEL_PHOTO_REGION_MISMATCH"));

        // 다른 커플의 서울 사진 지정 시도 -> 404 TRAVEL_PHOTO_NOT_FOUND
        updateCover(minji, "SEOUL", otherSeoulLog.getPhotos().get(0).getId())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRAVEL_PHOTO_NOT_FOUND"));

        // 없는 사진 ID -> 404 TRAVEL_PHOTO_NOT_FOUND
        updateCover(minji, "SEOUL", 999999L)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRAVEL_PHOTO_NOT_FOUND"));

        // 없는 지역 코드 -> 400 INVALID_INPUT
        updateCover(minji, "ATLANTIS", busanLog.getPhotos().get(0).getId())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        // photoId 누락 -> 400 INVALID_INPUT
        mockMvc.perform(put("/api/travel/regions/SEOUL/cover")
                        .header("Authorization", bearer(minji))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    // ---------- 헬퍼 ----------

    private ResultActions updateCover(User user, String region, Long photoId) throws Exception {
        return mockMvc.perform(put("/api/travel/regions/{region}/cover", region)
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"photoId\":" + photoId + "}"));
    }

    private ResultActions getMap(User user) throws Exception {
        return mockMvc.perform(get("/api/travel/map")
                .header("Authorization", bearer(user)));
    }

    private ResultActions getStamps(User user) throws Exception {
        return mockMvc.perform(get("/api/travel/stamps")
                .header("Authorization", bearer(user)));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private User newUser(String nickname, Gender gender) {
        User user = User.ofSocial(Provider.KAKAO, "travel-map-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, gender);
        return userRepository.save(user);
    }

    private void setNow(LocalDateTime dateTime) {
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(dateTime.atZone(SEOUL).toInstant());
    }
}
