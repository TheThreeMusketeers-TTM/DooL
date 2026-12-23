package com.dool.domain.timelapse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.timelapse.entity.Clip;
import com.dool.domain.timelapse.event.ClipUploadedEvent;
import com.dool.domain.timelapse.repository.ClipRepository;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 타임랩스 클립 올리기·오늘·이번 주 조회 (DL-51). 기준일 2026-12-23(수), 이번 주는 12/21(월)~12/27(일) */
@SpringBootTest
@Transactional
@RecordApplicationEvents
class TimelapseApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDate WED = LocalDate.of(2026, 12, 23);
    private static final LocalDate MON = LocalDate.of(2026, 12, 21);
    private static final LocalDate SUN = LocalDate.of(2026, 12, 27);

    @MockitoBean
    private Clock clock;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CoupleRepository coupleRepository;

    @Autowired
    private ClipRepository clipRepository;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private ApplicationEvents events;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        setNow(WED.atTime(9, 0));
        minji = newUser("민지");
        junho = newUser("준호");
        couple = coupleRepository.save(Couple.connect(minji, junho, MON.atTime(8, 0)));
    }

    // ---------- 올리기 ----------

    @Test
    void 클립을_올리면_주소와_길이를_저장하고_이벤트를_보낸다() throws Exception {
        setNow(WED.atTime(8, 15, 20));
        String url = videoUrl("mp4");

        upload(minji, url, "7.3")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.mine").value(true))
                .andExpect(jsonPath("$.userId").value(minji.getId()))
                .andExpect(jsonPath("$.seconds").value(7.3))
                .andExpect(jsonPath("$.videoUrl").value(url))
                .andExpect(jsonPath("$.createdAt").value("2026-12-23T08:15:20"))
                .andExpect(jsonPath("$.minuteOfDay").value(495));

        Clip saved = clipRepository.findAll().stream()
                .filter(c -> c.getCouple().getId().equals(couple.getId())).findFirst().orElseThrow();
        assertThat(saved.getSeconds()).isEqualByComparingTo("7.3");
        assertThat(saved.getVideoUrl()).isEqualTo(url);
        assertThat(events.stream(ClipUploadedEvent.class)).singleElement().satisfies(e -> {
            assertThat(e.coupleId()).isEqualTo(couple.getId());
            assertThat(e.clipId()).isEqualTo(saved.getId());
            assertThat(e.uploadedUserId()).isEqualTo(minji.getId());
            assertThat(e.partnerUserId()).isEqualTo(junho.getId());
            assertThat(e.seconds()).isEqualByComparingTo("7.3");
            assertThat(e.createdAt()).isEqualTo(WED.atTime(8, 15, 20));
        });
    }

    @Test
    void 딱_10초와_mov_영상은_올릴_수_있다() throws Exception {
        upload(minji, videoUrl("mov"), "10").andExpect(status().isCreated())
                .andExpect(jsonPath("$.seconds").value(10.0));
    }

    @Test
    void 길이는_소수_첫째_자리로_반올림한다() throws Exception {
        upload(minji, videoUrl("mp4"), "7.25").andExpect(status().isCreated())
                .andExpect(jsonPath("$.seconds").value(7.3));
        upload(minji, videoUrl("mp4"), "10.04").andExpect(status().isCreated())
                .andExpect(jsonPath("$.seconds").value(10.0));
    }

    @Test
    void 길이가_10초를_넘으면_400_INVALID_CLIP_SECONDS() throws Exception {
        upload(minji, videoUrl("mp4"), "10.1")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_CLIP_SECONDS"));
        upload(minji, videoUrl("mp4"), "15").andExpect(status().isBadRequest());

        assertThat(events.stream(ClipUploadedEvent.class)).isEmpty();
    }

    @Test
    void 길이가_0초_이하면_400_INVALID_CLIP_SECONDS() throws Exception {
        upload(minji, videoUrl("mp4"), "0")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_CLIP_SECONDS"));
        upload(minji, videoUrl("mp4"), "0.04").andExpect(status().isBadRequest());
        upload(minji, videoUrl("mp4"), "-3").andExpect(status().isBadRequest());
    }

    @Test
    void 업로드한_영상_주소가_아니면_400_INVALID_VIDEO_URL() throws Exception {
        String uuid = UUID.randomUUID().toString();
        String[] bad = {
                "https://example.com/clip.mp4",
                "https://example.com/files/videos/2026/12/" + uuid + ".mp4",
                "/files/images/2026/12/" + uuid + ".jpg",
                "/files/videos/2026/12/" + uuid + ".jpg",
                "/files/videos/../images/2026/12/" + uuid + ".mp4",
                "/files/videos/2026/12/../12/" + uuid + ".mp4",
                "/files/videos/" + uuid + ".mp4",
                "/files/videos/2026/12/my-clip.mp4",
        };
        for (String url : bad) {
            upload(minji, url, "5")
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("INVALID_VIDEO_URL"));
        }
        assertThat(clipRepository.findAll()).noneMatch(c -> c.getCouple().getId().equals(couple.getId()));
    }

    @Test
    void 주소나_길이가_없으면_400_INVALID_INPUT() throws Exception {
        postClip(minji, "{\"seconds\":5}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        postClip(minji, "{\"videoUrl\":\"" + videoUrl("mp4") + "\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        postClip(minji, "{\"videoUrl\":\"  \",\"seconds\":5}").andExpect(status().isBadRequest());
    }

    @Test
    void 커플이_아니면_404_NOT_COUPLED() throws Exception {
        User single = newUser("혼자");

        upload(single, videoUrl("mp4"), "5")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_COUPLED"));
        getToday(single).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
        getWeek(single).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    @Test
    void 토큰이_없으면_401() throws Exception {
        mockMvc.perform(get("/api/timelapse/clips/today")).andExpect(status().isUnauthorized());
    }

    // ---------- 오늘 ----------

    @Test
    void 오늘_클립은_찍은_순서대로_누가_몇_시에_찍었는지와_사람별_개수를_준다() throws Exception {
        saveClip(junho, "4.0", WED.atTime(13, 30));
        saveClip(minji, "7.3", WED.atTime(8, 15));
        saveClip(minji, "2.5", WED.atTime(21, 5));
        setNow(WED.atTime(22, 0));

        getToday(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value("2026-12-23"))
                .andExpect(jsonPath("$.now").value("2026-12-23T22:00:00"))
                .andExpect(jsonPath("$.myCount").value(2))
                .andExpect(jsonPath("$.partnerCount").value(1))
                .andExpect(jsonPath("$.clips.length()").value(3))
                .andExpect(jsonPath("$.clips[0].mine").value(true))
                .andExpect(jsonPath("$.clips[0].minuteOfDay").value(8 * 60 + 15))
                .andExpect(jsonPath("$.clips[1].mine").value(false))
                .andExpect(jsonPath("$.clips[1].userId").value(junho.getId()))
                .andExpect(jsonPath("$.clips[1].minuteOfDay").value(13 * 60 + 30))
                .andExpect(jsonPath("$.clips[2].createdAt").value("2026-12-23T21:05:00"));

        // 상대가 보면 나/상대가 반대로 보인다
        getToday(junho)
                .andExpect(jsonPath("$.myCount").value(1))
                .andExpect(jsonPath("$.partnerCount").value(2))
                .andExpect(jsonPath("$.clips[0].mine").value(false));
    }

    @Test
    void 오늘은_한국_시간_0시부터_다음_날_0시_전까지다() throws Exception {
        saveClip(minji, "3.0", WED.minusDays(1).atTime(23, 59, 59));
        saveClip(minji, "3.0", WED.atStartOfDay());
        saveClip(junho, "3.0", WED.atTime(23, 59, 59));
        saveClip(junho, "3.0", WED.plusDays(1).atStartOfDay());
        setNow(WED.atTime(23, 59, 59));

        getToday(minji)
                .andExpect(jsonPath("$.clips.length()").value(2))
                .andExpect(jsonPath("$.clips[0].createdAt").value("2026-12-23T00:00:00"))
                .andExpect(jsonPath("$.clips[0].minuteOfDay").value(0))
                .andExpect(jsonPath("$.clips[1].minuteOfDay").value(1439));
    }

    @Test
    void 오늘_클립이_없으면_빈_목록과_0개() throws Exception {
        getToday(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.myCount").value(0))
                .andExpect(jsonPath("$.partnerCount").value(0))
                .andExpect(jsonPath("$.clips.length()").value(0));
    }

    // ---------- 이번 주 ----------

    @Test
    void 이번_주_클립은_월요일부터_일요일까지_찍은_순서대로와_총_길이를_준다() throws Exception {
        saveClip(minji, "5.0", MON.minusDays(1).atTime(23, 59, 59)); // 지난주 일요일
        saveClip(junho, "4.2", WED.atTime(10, 0));
        saveClip(minji, "7.3", MON.atStartOfDay());
        saveClip(minji, "9.9", MON.atTime(20, 0));

        getWeek(minji)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate").value("2026-12-21"))
                .andExpect(jsonPath("$.endDate").value("2026-12-27"))
                .andExpect(jsonPath("$.count").value(3))
                .andExpect(jsonPath("$.totalSeconds").value(21.4))
                .andExpect(jsonPath("$.clips[0].createdAt").value("2026-12-21T00:00:00"))
                .andExpect(jsonPath("$.clips[0].mine").value(true))
                .andExpect(jsonPath("$.clips[1].createdAt").value("2026-12-21T20:00:00"))
                .andExpect(jsonPath("$.clips[2].mine").value(false))
                .andExpect(jsonPath("$.clips[2].userId").value(junho.getId()));
    }

    @Test
    void 일요일_밤에_봐도_그_주_월요일부터이고_다음_주_월요일_0시는_빠진다() throws Exception {
        saveClip(minji, "3.0", MON.atTime(9, 0));
        saveClip(junho, "3.0", SUN.atTime(23, 59, 59));
        saveClip(junho, "3.0", SUN.plusDays(1).atStartOfDay());
        setNow(SUN.atTime(23, 59, 59));

        getWeek(minji)
                .andExpect(jsonPath("$.startDate").value("2026-12-21"))
                .andExpect(jsonPath("$.endDate").value("2026-12-27"))
                .andExpect(jsonPath("$.count").value(2))
                .andExpect(jsonPath("$.totalSeconds").value(6.0));
    }

    @Test
    void 이번_주_클립이_없으면_총_길이_0() throws Exception {
        getWeek(minji)
                .andExpect(jsonPath("$.count").value(0))
                .andExpect(jsonPath("$.totalSeconds").value(0.0))
                .andExpect(jsonPath("$.clips.length()").value(0));
    }

    // ---------- 다른 커플 ----------

    @Test
    void 다른_커플_클립은_오늘과_이번_주에_보이지_않는다() throws Exception {
        User other1 = newUser("다른1");
        User other2 = newUser("다른2");
        Couple otherCouple = coupleRepository.save(Couple.connect(other1, other2, MON.atTime(8, 0)));
        clipRepository.save(Clip.of(otherCouple, other1, new BigDecimal("8.0"), videoUrl("mp4"), WED.atTime(8, 0)));
        saveClip(minji, "3.0", WED.atTime(8, 30));

        getToday(minji)
                .andExpect(jsonPath("$.myCount").value(1))
                .andExpect(jsonPath("$.partnerCount").value(0))
                .andExpect(jsonPath("$.clips.length()").value(1));
        getWeek(minji)
                .andExpect(jsonPath("$.count").value(1))
                .andExpect(jsonPath("$.totalSeconds").value(3.0));
        getToday(other2)
                .andExpect(jsonPath("$.partnerCount").value(1))
                .andExpect(jsonPath("$.clips.length()").value(1))
                .andExpect(jsonPath("$.clips[0].userId").value(other1.getId()));
    }

    // ---------- 도우미 ----------

    private void setNow(LocalDateTime seoulTime) {
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(seoulTime.atZone(SEOUL).toInstant());
    }

    private User newUser(String nickname) {
        User user = User.ofSocial(Provider.KAKAO, "timelapse-test-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, Gender.FEMALE);
        return userRepository.save(user);
    }

    /** 조회만 보는 테스트라 API를 거치지 않고 원하는 시각으로 바로 저장한다 */
    private void saveClip(User user, String seconds, LocalDateTime createdAt) {
        clipRepository.save(Clip.of(couple, user, new BigDecimal(seconds), videoUrl("mp4"), createdAt));
    }

    /** 업로드 API가 돌려주는 모양의 영상 주소 */
    private static String videoUrl(String extension) {
        return "/files/videos/2026/12/" + UUID.randomUUID() + "." + extension;
    }

    private ResultActions upload(User user, String videoUrl, String seconds) throws Exception {
        return postClip(user, "{\"videoUrl\":\"" + videoUrl + "\",\"seconds\":" + seconds + "}");
    }

    private ResultActions postClip(User user, String body) throws Exception {
        return mockMvc.perform(
                post("/api/timelapse/clips")
                        .header("Authorization", bearer(user))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body));
    }

    private ResultActions getToday(User user) throws Exception {
        return mockMvc.perform(get("/api/timelapse/clips/today").header("Authorization", bearer(user)));
    }

    private ResultActions getWeek(User user) throws Exception {
        return mockMvc.perform(get("/api/timelapse/clips/week").header("Authorization", bearer(user)));
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
