package com.dool.domain.travel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.entity.TravelRegion;
import com.dool.domain.travel.repository.TravelLogRepository;
import com.dool.domain.travel.repository.TravelPhotoRepository;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import com.jayway.jsonpath.JsonPath;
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

/** 여행 기록 CRUD API (DL-66) */
@SpringBootTest
@Transactional
class TravelLogApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 23, 23, 50);
    private static final String IMAGE_1 = "/files/images/2026/12/11111111-1111-1111-1111-111111111111.jpg";
    private static final String IMAGE_2 = "/files/images/2026/12/22222222-2222-2222-2222-222222222222.png";
    private static final String IMAGE_3 = "/files/images/2026/12/44444444-4444-4444-4444-444444444444.webp";
    private static final String VIDEO_URL = "/files/videos/2026/12/33333333-3333-3333-3333-333333333333.mp4";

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
    private TravelPhotoRepository travelPhotoRepository;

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
        couple = coupleRepository.save(Couple.connect(minji, junho, NOW.minusDays(10)));
    }

    // ---------- 여행 기록 등록 (C) ----------

    @Test
    void 당일치기_여행_기록과_다중_사진을_등록하면_201과_저장된_기록이_반환된다() throws Exception {
        String body = """
                {
                  "region": "SEOUL",
                  "visitDate": "2026-12-14",
                  "content": "  성수동 팝업스토어 돌고 서울숲 산책!\\n따뜻한 라떼도 마셨다.  ",
                  "photoUrls": [
                    "%s",
                    "%s"
                  ]
                }
                """.formatted(IMAGE_1, IMAGE_2);

        ResultActions result = create(minji, body)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.coupleId").value(couple.getId()))
                .andExpect(jsonPath("$.creatorId").value(minji.getId()))
                .andExpect(jsonPath("$.creatorNickname").value("민지"))
                .andExpect(jsonPath("$.region").value("SEOUL"))
                .andExpect(jsonPath("$.visitDate").value("2026-12-14"))
                .andExpect(jsonPath("$.visitEndDate").doesNotExist())
                .andExpect(jsonPath("$.content").value("성수동 팝업스토어 돌고 서울숲 산책!\n따뜻한 라떼도 마셨다."))
                .andExpect(jsonPath("$.photos.length()").value(2))
                .andExpect(jsonPath("$.photos[0].id").isNumber())
                .andExpect(jsonPath("$.photos[0].photoUrl").value(IMAGE_1))
                .andExpect(jsonPath("$.photos[0].sortOrder").value(0))
                .andExpect(jsonPath("$.photos[1].photoUrl").value(IMAGE_2))
                .andExpect(jsonPath("$.photos[1].sortOrder").value(1))
                .andExpect(jsonPath("$.editable").value(true))
                .andExpect(jsonPath("$.createdAt").value("2026-12-23T23:50:00"))
                .andExpect(jsonPath("$.updatedAt").doesNotExist());

        long id = logIdOf(result);
        TravelLog saved = travelLogRepository.findByIdAndCoupleId(id, couple.getId()).orElseThrow();
        assertThat(saved.getPhotos()).hasSize(2);
        assertThat(saved.getVisitEndDate()).isNull();
    }

    @Test
    void 연박_여행_기록을_등록하면_visitEndDate가_함께_저장된다() throws Exception {
        String body = """
                {
                  "region": "BUSAN",
                  "visitDate": "2026-11-15",
                  "visitEndDate": "2026-11-17",
                  "content": "광안리 2박 3일 여행",
                  "photoUrls": ["%s"]
                }
                """.formatted(IMAGE_1);

        create(junho, body)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.creatorId").value(junho.getId()))
                .andExpect(jsonPath("$.creatorNickname").value("준호"))
                .andExpect(jsonPath("$.region").value("BUSAN"))
                .andExpect(jsonPath("$.visitDate").value("2026-11-15"))
                .andExpect(jsonPath("$.visitEndDate").value("2026-11-17"));
    }

    @Test
    void 시작일과_종료일이_같으면_당일치기로_정규화되어_visitEndDate가_비워진다() throws Exception {
        String body = """
                {
                  "region": "JEJU",
                  "visitDate": "2026-08-09",
                  "visitEndDate": "2026-08-09",
                  "content": "당일치기 제주도!"
                }
                """;

        create(minji, body)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.visitEndDate").doesNotExist())
                .andExpect(jsonPath("$.photos.length()").value(0));
    }

    @Test
    void 사진_없이_일기만_작성해도_201로_저장된다() throws Exception {
        String body = """
                {
                  "region": "ULLEUNG",
                  "visitDate": "2026-09-01",
                  "content": "사진은 못 찍었지만 기억에 남는 울릉도 여행"
                }
                """;

        create(minji, body)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.region").value("ULLEUNG"))
                .andExpect(jsonPath("$.content").value("사진은 못 찍었지만 기억에 남는 울릉도 여행"))
                .andExpect(jsonPath("$.photos.length()").value(0));
    }

    @Test
    void 일기_없이_사진만_올려도_201로_저장된다() throws Exception {
        String body = """
                {
                  "region": "DOKDO",
                  "visitDate": "2026-09-02",
                  "content": "   ",
                  "photoUrls": ["%s"]
                }
                """.formatted(IMAGE_1);

        create(minji, body)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.region").value("DOKDO"))
                .andExpect(jsonPath("$.content").doesNotExist())
                .andExpect(jsonPath("$.photos.length()").value(1));
    }

    @Test
    void 일기와_사진이_모두_비어_있으면_400을_반환한다() throws Exception {
        String body = """
                {
                  "region": "SEOUL",
                  "visitDate": "2026-12-14",
                  "content": "   ",
                  "photoUrls": []
                }
                """;

        create(minji, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 종료일이_시작일보다_빠르면_400을_반환한다() throws Exception {
        String body = """
                {
                  "region": "BUSAN",
                  "visitDate": "2026-11-17",
                  "visitEndDate": "2026-11-15",
                  "content": "날짜 오류"
                }
                """;

        create(minji, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 사진이_10장을_초과하면_400을_반환한다() throws Exception {
        String urls = String.join(",", java.util.Collections.nCopies(11, "\"" + IMAGE_1 + "\""));
        String body = """
                {
                  "region": "GANGWON",
                  "visitDate": "2026-10-18",
                  "photoUrls": [%s]
                }
                """.formatted(urls);

        create(minji, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 업로드한_이미지_주소가_아니면_400_INVALID_IMAGE_URL을_반환한다() throws Exception {
        String externalBody = """
                {
                  "region": "SEOUL",
                  "visitDate": "2026-12-14",
                  "photoUrls": ["https://example.com/photo.jpg"]
                }
                """;
        create(minji, externalBody)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_IMAGE_URL"));

        String videoBody = """
                {
                  "region": "SEOUL",
                  "visitDate": "2026-12-14",
                  "photoUrls": ["%s"]
                }
                """.formatted(VIDEO_URL);
        create(minji, videoBody)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_IMAGE_URL"));
    }

    @Test
    void 커플_미연결_사용자는_404_미인증_사용자는_401을_반환한다() throws Exception {
        User solo = newUser("솔로", Gender.MALE);
        String body = """
                {
                  "region": "SEOUL",
                  "visitDate": "2026-12-14",
                  "content": "혼자 여행"
                }
                """;

        create(solo, body)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));

        mockMvc.perform(post("/api/travel/logs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    // ---------- 여행 기록 조회 (R) ----------

    @Test
    void 전체_여행_기록을_조회하면_방문일_최신순으로_반환되고_작성자별_editable이_다르게_계산된다() throws Exception {
        User other1 = newUser("철수", Gender.MALE);
        User other2 = newUser("영희", Gender.FEMALE);
        Couple otherCouple = coupleRepository.save(Couple.connect(other1, other2, NOW));

        travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.SEOUL,
                LocalDate.of(2026, 5, 1), null, "봄 서울", List.of(IMAGE_1, IMAGE_2), NOW));
        travelLogRepository.save(TravelLog.of(
                couple, junho, TravelRegion.BUSAN,
                LocalDate.of(2026, 11, 15), LocalDate.of(2026, 11, 17), "가을 부산 2박 3일", List.of(IMAGE_2), NOW));
        travelLogRepository.save(TravelLog.of(
                otherCouple, other1, TravelRegion.SEOUL,
                LocalDate.of(2026, 12, 20), null, "다른 커플 기록", List.of(), NOW));

        // 민지 관점: 준호 글(0번)은 editable=false, 민지 글(1번)은 editable=true
        getLogs(minji, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.region").doesNotExist())
                .andExpect(jsonPath("$.totalCount").value(2))
                .andExpect(jsonPath("$.logs.length()").value(2))
                .andExpect(jsonPath("$.logs[0].region").value("BUSAN"))
                .andExpect(jsonPath("$.logs[0].visitEndDate").value("2026-11-17"))
                .andExpect(jsonPath("$.logs[0].creatorNickname").value("준호"))
                .andExpect(jsonPath("$.logs[0].editable").value(false))
                .andExpect(jsonPath("$.logs[1].region").value("SEOUL"))
                .andExpect(jsonPath("$.logs[1].creatorNickname").value("민지"))
                .andExpect(jsonPath("$.logs[1].editable").value(true))
                .andExpect(jsonPath("$.logs[1].photos.length()").value(2))
                .andExpect(jsonPath("$.logs[1].photos[0].photoUrl").value(IMAGE_1))
                .andExpect(jsonPath("$.logs[1].photos[1].photoUrl").value(IMAGE_2));

        // 준호 관점: 준호 글(0번)은 editable=true, 민지 글(1번)은 editable=false
        getLogs(junho, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.logs[0].editable").value(true))
                .andExpect(jsonPath("$.logs[1].editable").value(false));
    }

    @Test
    void 특정_지역으로_필터링하면_해당_지역_기록만_조회되고_기록이_없으면_빈_목록을_반환한다() throws Exception {
        travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.SEOUL,
                LocalDate.of(2026, 6, 1), null, "여름 서울", List.of(), NOW));
        travelLogRepository.save(TravelLog.of(
                couple, junho, TravelRegion.SEOUL,
                LocalDate.of(2026, 12, 1), null, "겨울 서울", List.of(IMAGE_1), NOW));
        travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.DOKDO,
                LocalDate.of(2026, 8, 15), null, "독도 여행", List.of(), NOW));

        getLogs(minji, "seoul")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.region").value("SEOUL"))
                .andExpect(jsonPath("$.totalCount").value(2))
                .andExpect(jsonPath("$.logs[0].content").value("겨울 서울"))
                .andExpect(jsonPath("$.logs[1].content").value("여름 서울"));

        getLogs(minji, "DOKDO")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.region").value("DOKDO"))
                .andExpect(jsonPath("$.totalCount").value(1));

        getLogs(minji, "JEJU")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.region").value("JEJU"))
                .andExpect(jsonPath("$.totalCount").value(0))
                .andExpect(jsonPath("$.logs.length()").value(0));
    }

    @Test
    void 존재하지_않는_지역_코드로_조회하면_400을_반환한다() throws Exception {
        getLogs(minji, "ATLANTIS")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void 단건_상세_조회로_우리_커플의_기록은_볼_수_있고_다른_커플이나_없는_기록은_404를_반환한다() throws Exception {
        TravelLog saved = travelLogRepository.save(TravelLog.of(
                couple, minji, TravelRegion.GANGWON,
                LocalDate.of(2026, 10, 18), null, "강릉 바다 산책", List.of(IMAGE_1, IMAGE_2), NOW));

        User other1 = newUser("철수", Gender.MALE);
        User other2 = newUser("영희", Gender.FEMALE);
        Couple otherCouple = coupleRepository.save(Couple.connect(other1, other2, NOW));
        TravelLog otherLog = travelLogRepository.save(TravelLog.of(
                otherCouple, other1, TravelRegion.GANGWON,
                LocalDate.of(2026, 10, 19), null, "남의 커플 글", List.of(), NOW));

        // 파트너(준호)도 조회 가능, 단 editable은 false
        getLog(junho, saved.getId())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(saved.getId()))
                .andExpect(jsonPath("$.region").value("GANGWON"))
                .andExpect(jsonPath("$.content").value("강릉 바다 산책"))
                .andExpect(jsonPath("$.photos.length()").value(2))
                .andExpect(jsonPath("$.editable").value(false));

        // 다른 커플 글 → 404 (존재 여부 노출 방지)
        getLog(minji, otherLog.getId())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRAVEL_LOG_NOT_FOUND"));

        // 없는 ID → 404
        getLog(minji, 999999L)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRAVEL_LOG_NOT_FOUND"));
    }

    // ---------- 여행 기록 수정 (U) ----------

    @Test
    void 작성자_본인이_여행_기록과_사진을_수정하면_200이_반환되고_유지된_사진의_id가_보존된다() throws Exception {
        TravelLog saved = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, minji, TravelRegion.GANGWON,
                LocalDate.of(2026, 10, 18), null, "강릉 바다",
                List.of(IMAGE_1, IMAGE_2), NOW));
        Long photo2OriginalId = saved.getPhotos().get(1).getId();

        setNow(NOW.plusHours(2));
        String body = """
                {
                  "region": "ULLEUNG",
                  "visitDate": "2026-10-18",
                  "visitEndDate": "2026-10-20",
                  "content": "울릉도 2박 3일로 수정!",
                  "photoUrls": [
                    "%s",
                    "%s"
                  ]
                }
                """.formatted(IMAGE_2, IMAGE_3);

        update(minji, saved.getId(), body)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(saved.getId()))
                .andExpect(jsonPath("$.region").value("ULLEUNG"))
                .andExpect(jsonPath("$.visitDate").value("2026-10-18"))
                .andExpect(jsonPath("$.visitEndDate").value("2026-10-20"))
                .andExpect(jsonPath("$.content").value("울릉도 2박 3일로 수정!"))
                .andExpect(jsonPath("$.photos.length()").value(2))
                .andExpect(jsonPath("$.photos[0].id").value(photo2OriginalId))
                .andExpect(jsonPath("$.photos[0].photoUrl").value(IMAGE_2))
                .andExpect(jsonPath("$.photos[0].sortOrder").value(0))
                .andExpect(jsonPath("$.photos[1].id").isNumber())
                .andExpect(jsonPath("$.photos[1].photoUrl").value(IMAGE_3))
                .andExpect(jsonPath("$.photos[1].sortOrder").value(1))
                .andExpect(jsonPath("$.editable").value(true))
                .andExpect(jsonPath("$.updatedAt").value("2026-12-24T01:50:00"));
    }

    @Test
    void 연박_기록을_당일치기_글만_있는_기록으로_수정할_수_있다() throws Exception {
        TravelLog saved = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, minji, TravelRegion.BUSAN,
                LocalDate.of(2026, 11, 15), LocalDate.of(2026, 11, 17), "부산 여행",
                List.of(IMAGE_1), NOW));

        String body = """
                {
                  "region": "BUSAN",
                  "visitDate": "2026-11-15",
                  "content": "사진 빼고 일기만 남기기"
                }
                """;

        update(minji, saved.getId(), body)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visitEndDate").doesNotExist())
                .andExpect(jsonPath("$.content").value("사진 빼고 일기만 남기기"))
                .andExpect(jsonPath("$.photos.length()").value(0));
    }

    @Test
    void 상대방이_작성한_여행_기록을_수정하려_하면_403_NOT_MY_TRAVEL_LOG를_반환한다() throws Exception {
        TravelLog minjiLog = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, minji, TravelRegion.SEOUL,
                LocalDate.of(2026, 12, 14), null, "민지 일기", List.of(), NOW));

        String body = """
                {
                  "region": "SEOUL",
                  "visitDate": "2026-12-14",
                  "content": "준호가 몰래 수정"
                }
                """;

        update(junho, minjiLog.getId(), body)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_MY_TRAVEL_LOG"));
    }

    @Test
    void 다른_커플의_기록이나_없는_기록을_수정하면_404를_반환한다() throws Exception {
        User other1 = newUser("철수", Gender.MALE);
        User other2 = newUser("영희", Gender.FEMALE);
        Couple otherCouple = coupleRepository.save(Couple.connect(other1, other2, NOW));
        TravelLog otherLog = travelLogRepository.saveAndFlush(TravelLog.of(
                otherCouple, other1, TravelRegion.JEJU,
                LocalDate.of(2026, 8, 9), null, "남의 커플 글", List.of(), NOW));

        String body = """
                {
                  "region": "JEJU",
                  "visitDate": "2026-08-09",
                  "content": "수정 시도"
                }
                """;

        update(minji, otherLog.getId(), body)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRAVEL_LOG_NOT_FOUND"));

        update(minji, 999999L, body)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRAVEL_LOG_NOT_FOUND"));
    }

    @Test
    void 수정_입력값이_유효하지_않으면_400을_반환한다() throws Exception {
        TravelLog saved = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, minji, TravelRegion.SEOUL,
                LocalDate.of(2026, 12, 14), null, "원본", List.of(IMAGE_1), NOW));

        // 일기와 사진 모두 비움
        update(minji, saved.getId(), """
                {
                  "region": "SEOUL",
                  "visitDate": "2026-12-14",
                  "content": "",
                  "photoUrls": []
                }
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        // 종료일이 시작일보다 빠름
        update(minji, saved.getId(), """
                {
                  "region": "SEOUL",
                  "visitDate": "2026-12-14",
                  "visitEndDate": "2026-12-10",
                  "content": "날짜 오류"
                }
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));

        // 업로드한 이미지가 아닌 주소
        update(minji, saved.getId(), """
                {
                  "region": "SEOUL",
                  "visitDate": "2026-12-14",
                  "photoUrls": ["https://example.com/bad.jpg"]
                }
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_IMAGE_URL"));
    }

    // ---------- 여행 기록 삭제 (D) ----------

    @Test
    void 작성자_본인이_여행_기록을_삭제하면_204가_반환되고_첨부_사진도_함께_삭제된다() throws Exception {
        TravelLog saved = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, minji, TravelRegion.SEOUL,
                LocalDate.of(2026, 12, 14), null, "삭제할 여행 기록",
                List.of(IMAGE_1, IMAGE_2), NOW));

        deleteLog(minji, saved.getId())
                .andExpect(status().isNoContent());

        travelLogRepository.flush();
        assertThat(travelLogRepository.findById(saved.getId())).isEmpty();
        assertThat(travelPhotoRepository.findAllByTravelLogIdOrderBySortOrderAscIdAsc(saved.getId())).isEmpty();
    }

    @Test
    void 상대방이_작성한_여행_기록을_삭제하려_하면_403_NOT_MY_TRAVEL_LOG를_반환하고_기록이_유지된다() throws Exception {
        TravelLog minjiLog = travelLogRepository.saveAndFlush(TravelLog.of(
                couple, minji, TravelRegion.BUSAN,
                LocalDate.of(2026, 11, 15), null, "민지가 쓴 부산 일기",
                List.of(IMAGE_1), NOW));

        deleteLog(junho, minjiLog.getId())
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("NOT_MY_TRAVEL_LOG"));

        assertThat(travelLogRepository.findById(minjiLog.getId())).isPresent();
    }

    @Test
    void 다른_커플의_기록이나_없는_기록을_삭제하면_404를_반환한다() throws Exception {
        User other1 = newUser("철수", Gender.MALE);
        User other2 = newUser("영희", Gender.FEMALE);
        Couple otherCouple = coupleRepository.save(Couple.connect(other1, other2, NOW));
        TravelLog otherLog = travelLogRepository.saveAndFlush(TravelLog.of(
                otherCouple, other1, TravelRegion.JEJU,
                LocalDate.of(2026, 8, 9), null, "남의 커플 글", List.of(), NOW));

        deleteLog(minji, otherLog.getId())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRAVEL_LOG_NOT_FOUND"));

        deleteLog(minji, 999999L)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRAVEL_LOG_NOT_FOUND"));
    }

    // ---------- 헬퍼 ----------

    private ResultActions deleteLog(User user, Long logId) throws Exception {
        return mockMvc.perform(delete("/api/travel/logs/{logId}", logId)
                .header("Authorization", bearer(user)));
    }

    private ResultActions update(User user, Long logId, String body) throws Exception {
        return mockMvc.perform(patch("/api/travel/logs/{logId}", logId)
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private ResultActions getLogs(User user, String region) throws Exception {
        var req = get("/api/travel/logs").header("Authorization", bearer(user));
        if (region != null) {
            req.param("region", region);
        }
        return mockMvc.perform(req);
    }

    private ResultActions getLog(User user, Long logId) throws Exception {
        return mockMvc.perform(get("/api/travel/logs/{logId}", logId)
                .header("Authorization", bearer(user)));
    }

    private ResultActions create(User user, String body) throws Exception {
        return mockMvc.perform(post("/api/travel/logs")
                .header("Authorization", bearer(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private long logIdOf(ResultActions result) throws Exception {
        String json = result.andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(json, "$.id")).longValue();
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }

    private User newUser(String nickname, Gender gender) {
        User user = User.ofSocial(Provider.KAKAO, "travel-api-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, gender);
        return userRepository.save(user);
    }

    private void setNow(LocalDateTime dateTime) {
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(dateTime.atZone(SEOUL).toInstant());
    }
}
