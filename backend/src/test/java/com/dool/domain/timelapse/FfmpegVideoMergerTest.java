package com.dool.domain.timelapse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

import com.dool.domain.timelapse.service.FfmpegVideoMerger;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/** 진짜 ffmpeg로 합쳐 본다. ffmpeg가 없는 PC에서는 건너뛴다. PATH에 없으면 FFMPEG_PATH로 알려 준다 */
class FfmpegVideoMergerTest {

    private static final String FFMPEG = System.getenv().getOrDefault("FFMPEG_PATH", "ffmpeg");

    @TempDir
    Path dir;

    private final FfmpegVideoMerger merger = new FfmpegVideoMerger(FFMPEG);

    @BeforeEach
    void ffmpeg가_있을_때만() {
        assumeTrue(merger.isAvailable(), "ffmpeg가 없어서 건너뜀");
    }

    @Test
    void 세로_가로_소리_없는_영상을_세로_영상_하나로_합친다() throws Exception {
        Path portrait = clip("a.mp4", "red", "720x1280", 1, true);
        Path landscape = clip("b.mov", "lime", "1280x720", 1, true);
        Path silent = clip("c.mp4", "blue", "720x1280", 1, false);

        Path made = merger.merge(List.of(portrait, landscape, silent), workDir());

        String info = info(made);
        assertThat(info).contains("Video: h264").contains("yuv420p").contains("720x1280").contains("30 fps");
        assertThat(info).contains("Audio: aac");
        assertThat(seconds(info)).isCloseTo(3.0, within(0.2));
        // 순서와 검은 여백: 가운데 색은 빨강 → 초록 → 파랑, 가로 영상의 위쪽은 검정
        assertThat(pixel(made, 0.5, 360, 640)).satisfies(c -> assertBright(c, 0));
        assertThat(pixel(made, 1.5, 360, 640)).satisfies(c -> assertBright(c, 1));
        assertThat(pixel(made, 2.5, 360, 640)).satisfies(c -> assertBright(c, 2));
        assertThat(pixel(made, 1.5, 360, 100)).allSatisfy(v -> assertThat(v).isLessThan(30));
        assertThat(pixel(made, 0.5, 360, 100)).satisfies(c -> assertBright(c, 0));
    }

    @Test
    void 폰처럼_옆으로_저장하고_돌려_보라고_적은_영상은_세로로_꽉_찬다() throws Exception {
        Path sideways = clip("side.mov", "red", "1280x720", 1, true);
        Path phone = dir.resolve("phone.mov");
        run("-display_rotation", "90", "-i", sideways.toString(), "-c", "copy", phone.toString());

        Path made = merger.merge(List.of(phone), workDir());

        assertThat(info(made)).contains("720x1280");
        assertThat(pixel(made, 0.5, 360, 100)).satisfies(c -> assertBright(c, 0));
    }

    @Test
    void 찍은_곳_정보는_옮기지_않고_길이는_클립_최대까지만_쓴다() throws Exception {
        Path tagged = dir.resolve("tagged.mov");
        run("-i", clip("long.mp4", "red", "160x284", 13, true).toString(), "-c", "copy",
                "-metadata", "location=+37.5665+126.9780/", tagged.toString());
        assertThat(info(tagged)).contains("37.5665");

        String info = info(merger.merge(List.of(tagged), workDir()));

        assertThat(info).doesNotContain("37.5665");
        assertThat(seconds(info)).isCloseTo(10.5, within(0.2));
    }

    @Test
    void 영상이_아니거나_없는_파일이면_실패한다() throws Exception {
        Path broken = Files.writeString(dir.resolve("broken.mp4"), "영상 아님");

        assertThatThrownBy(() -> merger.merge(List.of(broken), workDir())).isInstanceOf(IOException.class);
        assertThatThrownBy(() -> merger.merge(List.of(dir.resolve("none.mp4")), workDir())).isInstanceOf(IOException.class);
    }

    @Test
    void 실행_파일이_없으면_쓸_수_없다고_알린다() {
        assertThat(new FfmpegVideoMerger("no-such-ffmpeg").isAvailable()).isFalse();
    }

    // ---------- 도우미 ----------

    private Path workDir() throws IOException {
        return Files.createTempDirectory(dir, "work");
    }

    private Path clip(String name, String color, String size, int seconds, boolean sound) throws Exception {
        List<String> args = new ArrayList<>(List.of("-f", "lavfi", "-i", "color=" + color + ":s=" + size + ":r=30"));
        if (sound) {
            args.addAll(List.of("-f", "lavfi", "-i", "sine=440"));
        }
        args.addAll(List.of("-t", String.valueOf(seconds), "-pix_fmt", "yuv420p", dir.resolve(name).toString()));
        run(args.toArray(String[]::new));
        return dir.resolve(name);
    }

    private static void assertBright(List<? extends Integer> rgb, int channel) {
        for (int i = 0; i < 3; i++) {
            if (i == channel) {
                assertThat(rgb.get(i)).isGreaterThan(200);
            } else {
                assertThat(rgb.get(i)).isLessThan(60);
            }
        }
    }

    private List<Integer> pixel(Path video, double at, int x, int y) throws Exception {
        Path raw = dir.resolve("pixel.rgb");
        run("-y", "-ss", String.valueOf(at), "-i", video.toString(), "-frames:v", "1",
                "-vf", "crop=2:2:" + x + ":" + y, "-pix_fmt", "rgb24", "-f", "rawvideo", raw.toString());
        byte[] rgb = Files.readAllBytes(raw);
        return List.of(rgb[0] & 0xFF, rgb[1] & 0xFF, rgb[2] & 0xFF);
    }

    private static double seconds(String info) {
        Matcher m = Pattern.compile("Duration: (\\d+):(\\d+):([\\d.]+)").matcher(info);
        assertThat(m.find()).isTrue();
        return Integer.parseInt(m.group(1)) * 3600 + Integer.parseInt(m.group(2)) * 60 + Double.parseDouble(m.group(3));
    }

    private String info(Path video) throws Exception {
        return exec(List.of("-i", video.toString()));
    }

    private void run(String... args) throws Exception {
        String log = exec(List.of(args));
        assertThat(Files.size(Path.of(args[args.length - 1]))).as(log).isPositive();
    }

    private static String exec(List<String> args) throws Exception {
        List<String> command = new ArrayList<>(List.of(FFMPEG, "-hide_banner", "-nostdin"));
        command.addAll(args);
        Process process = new ProcessBuilder(command).redirectErrorStream(true).start();
        String log = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        process.waitFor();
        return log;
    }
}
