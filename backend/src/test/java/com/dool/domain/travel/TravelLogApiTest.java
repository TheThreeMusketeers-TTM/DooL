package com.dool.domain.travel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.travel.entity.TravelLog;
import com.dool.domain.travel.repository.TravelLogRepository;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import com.jayway.jsonpath.JsonPath;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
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

    // ---------- 헬퍼 ----------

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
