package com.dool.domain.timelapse.service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * ffmpeg로 합친다. 폰마다 크기·방향·소리가 달라서 하나씩 같은 모양(세로 720×1280, 30fps)으로 바꾼 다음 이어 붙인다.
 * 클립이 720p로 찍혀서 더 크게 만들어도 선명해지지 않는다. 가로 영상은 위아래를 검게 채운다.
 */
@Component
public class FfmpegVideoMerger implements VideoMerger {

    private static final Duration TIME_LIMIT = Duration.ofMinutes(5);
    private static final Duration CHECK_LIMIT = Duration.ofSeconds(10);
    /** 앱은 10.5초 영상까지 받는다. 길이를 속인 긴 영상이 와도 여기까지만 쓴다 */
    private static final String MAX_CLIP_SECONDS = "10.5";
    private static final String VIDEO_FILTER = "scale=720:1280:force_original_aspect_ratio=decrease:force_divisible_by=2,"
            + "pad=720:1280:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=30,format=yuv420p";
    private static final Pattern AUDIO_STREAM = Pattern.compile("Stream #0:\\d+.*: Audio: ");
    private static final int LOG_TAIL = 1000;

    private final String ffmpeg;

    public FfmpegVideoMerger(@Value("${timelapse.ffmpeg-path:ffmpeg}") String ffmpeg) {
        this.ffmpeg = ffmpeg;
    }

    @Override
    public boolean isAvailable() {
        try {
            Process process = new ProcessBuilder(ffmpeg, "-version")
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                    .redirectError(ProcessBuilder.Redirect.DISCARD)
                    .start();
            return waitFor(process, CHECK_LIMIT) == 0;
        } catch (IOException e) {
            return false;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    @Override
    public Path merge(List<Path> videos, Path workDir) throws IOException, InterruptedException {
        long deadline = System.nanoTime() + TIME_LIMIT.toNanos();
        List<String> parts = new ArrayList<>();
        for (Path video : videos) {
            String part = "part%d.mov".formatted(parts.size());
            normalize(video, part, workDir, deadline);
            parts.add(part);
        }
        Files.writeString(workDir.resolve("list.txt"),
                parts.stream().map("file '%s'\n"::formatted).collect(Collectors.joining()));
        run(workDir, deadline, List.of("-f", "concat", "-i", "list.txt",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "weekly.mp4"));
        return workDir.resolve("weekly.mp4");
    }

    /** 소리는 압축하지 않고 두었다가 이어 붙일 때 한 번만 압축한다. 클립마다 압축하면 이음매에서 소리가 튄다 */
    private void normalize(Path video, String part, Path workDir, long deadline) throws IOException, InterruptedException {
        // 올린 파일이 다른 파일을 가리키는 목록이어도 따라가지 않게 mp4·mov로만 읽는다
        List<String> args = new ArrayList<>(List.of("-f", "mov", "-i", video.toString()));
        if (!hasAudio(video, workDir, deadline)) {
            args.addAll(List.of("-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-map", "0:v:0", "-map", "1:a:0"));
        } else {
            args.addAll(List.of("-map", "0:v:0", "-map", "0:a:0"));
        }
        // 찍은 곳 같은 정보(map_metadata)는 옮기지 않는다. 소리가 짧으면 채워서(apad) 화면 길이에 맞춘다
        args.addAll(List.of("-map_metadata", "-1", "-vf", VIDEO_FILTER, "-af", "aresample=48000,apad",
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2",
                "-t", MAX_CLIP_SECONDS, "-shortest", part));
        run(workDir, deadline, args);
    }

    private boolean hasAudio(Path video, Path workDir, long deadline) throws IOException, InterruptedException {
        Path log = workDir.resolve("probe.log");
        // 만들 파일을 안 적으면 정보만 보여 주고 오류 코드로 끝난다
        start(workDir, log, deadline, List.of("-f", "mov", "-i", video.toString()));
        return AUDIO_STREAM.matcher(readLog(log)).find();
    }

    private void run(Path workDir, long deadline, List<String> args) throws IOException, InterruptedException {
        Path log = workDir.resolve("ffmpeg.log");
        List<String> quiet = new ArrayList<>(List.of("-y", "-loglevel", "error"));
        quiet.addAll(args);
        int exit = start(workDir, log, deadline, quiet);
        if (exit != 0) {
            String text = readLog(log);
            throw new IOException("ffmpeg 오류 %d: %s".formatted(exit, text.substring(Math.max(0, text.length() - LOG_TAIL))));
        }
    }

    private int start(Path workDir, Path log, long deadline, List<String> args) throws IOException, InterruptedException {
        List<String> command = new ArrayList<>(List.of(ffmpeg, "-hide_banner", "-nostdin"));
        command.addAll(args);
        Process process = new ProcessBuilder(command)
                .directory(workDir.toFile())
                .redirectErrorStream(true)
                .redirectOutput(log.toFile())
                .start();
        return waitFor(process, Duration.ofNanos(deadline - System.nanoTime()));
    }

    /** 시간이 넘거나 서버가 꺼질 때 ffmpeg가 남지 않게 끝까지 정리한다 */
    private static int waitFor(Process process, Duration limit) throws IOException, InterruptedException {
        try {
            if (!process.waitFor(limit.toMillis(), TimeUnit.MILLISECONDS)) {
                throw new IOException("ffmpeg가 제시간에 끝나지 않음");
            }
            return process.exitValue();
        } finally {
            if (process.isAlive()) {
                process.destroyForcibly().onExit().join(); // 파일을 놓아야 임시 폴더를 지울 수 있다
            }
        }
    }

    private static String readLog(Path log) throws IOException {
        return new String(Files.readAllBytes(log), StandardCharsets.UTF_8);
    }
}
