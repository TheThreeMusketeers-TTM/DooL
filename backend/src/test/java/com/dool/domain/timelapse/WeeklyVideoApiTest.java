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
import com.dool.domain.timelapse.repository.ClipRepository;
import com.dool.domain.timelapse.service.VideoMerger;
import com.dool.domain.user.entity.Gender;
import com.dool.domain.user.entity.Provider;
import com.dool.domain.user.entity.User;
import com.dool.domain.user.repository.UserRepository;
import com.dool.global.auth.JwtProvider;
import com.jayway.jsonpath.JsonPath;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** 주간 영상 하나로 합치기 (DL-54). ffmpeg 대신 가짜로 돈다. 기준일 2026-12-23(수), 이번 주는 12/21(월)~12/27(일) */
@SpringBootTest
@Transactional
class WeeklyVideoApiTest {

    private static final AtomicInteger SEQ = new AtomicInteger();
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final LocalDate WED = LocalDate.of(2026, 12, 23);
    private static final LocalDate MON = LocalDate.of(2026, 12, 21);
    private static final Path UPLOADS = Path.of("build/test-uploads").toAbsolutePath();

    @TestConfiguration
    static class Config {
        @Bean
        @Primary
        FakeMerger fakeMerger() {
            return new FakeMerger();
        }
    }

    /** 받은 영상 내용을 이어 붙인 글자 파일을 만든다 */
    static class FakeMerger implements VideoMerger {
        final List<Path> workDirs = new CopyOnWriteArrayList<>();
        volatile boolean available;
        volatile boolean broken;
        volatile CountDownLatch gate;

        void reset() {
            workDirs.clear();
            available = true;
            broken = false;
            gate = new CountDownLatch(0);
        }

        @Override
        public boolean isAvailable() {
            return available;
        }

        @Override
        public Path merge(List<Path> videos, Path workDir) throws IOException, InterruptedException {
            workDirs.add(workDir);
            Files.writeString(workDir.resolve("part0.mov"), "임시");
            gate.await();
            if (broken) {
                throw new IOException("깨진 영상");
            }
            StringBuilder all = new StringBuilder();
            for (Path video : videos) {
                all.append(Files.readString(video));
            }
            return Files.writeString(workDir.resolve("weekly.mp4"), all);
        }
    }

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
    private FakeMerger merger;

    private MockMvc mockMvc;
    private User minji;
    private User junho;
    private Couple couple;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        merger.reset();
        given(clock.getZone()).willReturn(SEOUL);
        given(clock.instant()).willReturn(WED.atTime(9, 0).atZone(SEOUL).toInstant());
        minji = newUser("민지");
        junho = newUser("준호");
        couple = coupleRepository.save(Couple.connect(minji, junho, MON.atTime(8, 0)));
    }

    @AfterEach
    void 멈춘_작업을_풀어_준다() {
        merger.gate.countDown();
    }

    @Test
    void 이번_주_두_사람_클립을_찍은_순서대로_이어_하나로_만든다() throws Exception {
        saveClip(junho, "나", MON.atTime(20, 0));
        saveClip(minji, "가", MON.atTime(10, 0));
        saveClip(minji, "다", WED.atTime(8, 0));
        saveClip(minji, "지난주", MON.minusDays(1).atTime(10, 0));

        String id = making(minji);
        String url = waitReady(minji, id);

        assertThat(url).isEqualTo("/files/weekly/" + couple.getId() + "/" + id + ".mp4");
        assertThat(Files.readString(fileOf(url))).isEqualTo("가나다");
        mockMvc.perform(get(url)).andExpect(status().isOk());
    }

    @Test
    void 새_클립이_없으면_짝꿍이_눌러도_만든_영상을_다시_쓴다() throws Exception {
        saveClip(minji, "가", MON.atTime(10, 0));
        String url = waitReady(minji, making(minji));

        make(junho).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("READY"))
                .andExpect(jsonPath("$.url").value(url));

        assertThat(merger.workDirs).hasSize(1);
    }

    @Test
    void 새_클립이_생기면_새로_만들고_하루_지난_영상만_지운다() throws Exception {
        saveClip(minji, "가", MON.atTime(10, 0));
        String old = waitReady(minji, making(minji));
        saveClip(junho, "나", MON.atTime(11, 0));
        String recent = waitReady(minji, making(minji));
        Files.setLastModifiedTime(fileOf(old), FileTime.from(Instant.now().minus(25, ChronoUnit.HOURS)));
        saveClip(junho, "다", MON.atTime(12, 0));

        String now = waitReady(minji, making(minji));

        assertThat(Files.readString(fileOf(now))).isEqualTo("가나다");
        assertThat(fileOf(recent)).exists();
        assertThat(fileOf(old)).doesNotExist();
    }

    @Test
    void 만드는_중에_둘이_같이_눌러도_한_번만_만든다() throws Exception {
        saveClip(minji, "가", MON.atTime(10, 0));
        merger.gate = new CountDownLatch(1);

        String id = making(minji);
        assertThat(making(junho)).isEqualTo(id);
        getVideo(junho, id).andExpect(jsonPath("$.status").value("MAKING")).andExpect(jsonPath("$.url").isEmpty());
        merger.gate.countDown();

        waitReady(junho, id);
        assertThat(merger.workDirs).hasSize(1);
    }

    @Test
    void 다_만들면_임시_파일을_지운다() throws Exception {
        saveClip(minji, "가", MON.atTime(10, 0));

        waitReady(minji, making(minji));

        assertThat(merger.workDirs).singleElement().satisfies(dir -> assertThat(dir).doesNotExist());
    }

    @Test
    void 실패하면_임시_파일을_지우고_다시_누르면_새로_만든다() throws Exception {
        saveClip(minji, "가", MON.atTime(10, 0));
        merger.broken = true;

        String id = making(minji);
        assertThat(waitDone(minji, id)).isEqualTo("FAILED");
        assertThat(merger.workDirs).singleElement().satisfies(dir -> assertThat(dir).doesNotExist());

        merger.broken = false;
        assertThat(making(minji)).isEqualTo(id);
        waitReady(minji, id);
    }

    @Test
    void 갑자기_꺼져서_남은_임시_폴더는_다음에_만들_때_지운다() throws Exception {
        Path root = Files.createDirectories(Path.of(System.getProperty("java.io.tmpdir"), "dool-weekly-video"));
        Path leftover = Files.createTempDirectory(root, "make");
        Files.writeString(leftover.resolve("part0.mov"), "임시");
        Files.setLastModifiedTime(leftover, FileTime.from(Instant.now().minus(2, ChronoUnit.HOURS)));
        saveClip(minji, "가", MON.atTime(10, 0));

        waitReady(minji, making(minji));

        assertThat(leftover).doesNotExist();
    }

    @Test
    void 이번_주_클립이_없으면_404_NO_WEEKLY_CLIPS() throws Exception {
        saveClip(minji, "지난주", MON.minusDays(1).atTime(10, 0));

        make(minji).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NO_WEEKLY_CLIPS"));
    }

    @Test
    void ffmpeg가_없으면_503_VIDEO_MAKER_UNAVAILABLE() throws Exception {
        saveClip(minji, "가", MON.atTime(10, 0));
        merger.available = false;

        make(minji).andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("VIDEO_MAKER_UNAVAILABLE"));
        assertThat(merger.workDirs).isEmpty();
    }

    @Test
    void 연결_안_된_사람은_NOT_COUPLED() throws Exception {
        User alone = newUser("혼자");

        make(alone).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
        getVideo(alone, "0".repeat(64)).andExpect(jsonPath("$.code").value("NOT_COUPLED"));
    }

    @Test
    void 다른_커플의_영상과_이상한_id는_찾을_수_없다() throws Exception {
        saveClip(minji, "가", MON.atTime(10, 0));
        String id = making(minji);
        waitReady(minji, id);
        User other = newUser("다른이");
        coupleRepository.save(Couple.connect(other, newUser("다른짝"), MON.atTime(8, 0)));

        getVideo(other, id).andExpect(jsonPath("$.status").value("FAILED")).andExpect(jsonPath("$.url").isEmpty());
        getVideo(minji, "..").andExpect(jsonPath("$.url").doesNotExist());
        getVideo(minji, "abc").andExpect(jsonPath("$.status").value("FAILED"));
    }

    @Test
    void 토큰이_없으면_401() throws Exception {
        mockMvc.perform(post("/api/timelapse/weekly-video")).andExpect(status().isUnauthorized());
    }

    // ---------- 도우미 ----------

    private User newUser(String nickname) {
        User user = User.ofSocial(Provider.KAKAO, "weekly-video-test-" + SEQ.incrementAndGet(), null);
        user.updateCharacter(nickname, Gender.FEMALE);
        return userRepository.save(user);
    }

    private void saveClip(User user, String content, LocalDateTime createdAt) throws IOException {
        String url = "/files/videos/2026/12/" + UUID.randomUUID() + ".mp4";
        Files.createDirectories(fileOf(url).getParent());
        Files.writeString(fileOf(url), content);
        clipRepository.save(Clip.of(couple, user, new BigDecimal("3.0"), url, createdAt));
    }

    private static Path fileOf(String url) {
        return UPLOADS.resolve(url.substring("/files/".length()));
    }

    private ResultActions make(User user) throws Exception {
        return mockMvc.perform(post("/api/timelapse/weekly-video").header("Authorization", bearer(user)));
    }

    private ResultActions getVideo(User user, String id) throws Exception {
        return mockMvc.perform(get("/api/timelapse/weekly-video/{id}", id).header("Authorization", bearer(user)));
    }

    /** 만들기를 시작하고 videoId를 돌려준다 */
    private String making(User user) throws Exception {
        String body = make(user).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("MAKING"))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.videoId");
    }

    private String waitDone(User user, String id) throws Exception {
        for (int i = 0; i < 200; i++) {
            String body = getVideo(user, id).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
            String status = JsonPath.read(body, "$.status");
            if (!status.equals("MAKING")) {
                return status;
            }
            Thread.sleep(25);
        }
        throw new AssertionError("5초 안에 끝나지 않음");
    }

    private String waitReady(User user, String id) throws Exception {
        assertThat(waitDone(user, id)).isEqualTo("READY");
        return JsonPath.read(getVideo(user, id).andReturn().getResponse().getContentAsString(), "$.url");
    }

    private String bearer(User user) {
        return "Bearer " + jwtProvider.createAccessToken(user.getId());
    }
}
