package com.dool.domain.timelapse.service;

import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.timelapse.dto.ClipResponse;
import com.dool.domain.timelapse.dto.WeeklyVideoResponse;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import com.dool.global.storage.FileFormat;
import com.dool.global.storage.FileStorage;
import jakarta.annotation.PreDestroy;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.FileSystemUtils;

/**
 * 이번 주 클립을 찍은 순서대로 이어 영상 하나로 만든다. 앱의 "릴스로 저장"이 쓴다.
 * 파일 이름(videoId)을 클립 목록으로 정해서, 목록이 같으면 이미 만든 파일을 다시 쓴다. 그래서 DB 테이블이 없다.
 * 만드는 중인지는 메모리에만 둔다. 서버를 여러 대로 늘리면 바꿔야 한다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WeeklyVideoService {

    /** 만드는 모양(크기 등)을 바꾸면 올린다. 그래야 예전 영상을 다시 쓰지 않는다 */
    private static final String VERSION = "1";
    private static final Pattern VIDEO_ID = Pattern.compile("[0-9a-f]{64}");
    private static final Duration KEEP_OLD_VIDEO = Duration.ofDays(1); // 받는 중인 폰이 있을 수 있어 바로 지우지 않는다
    private static final Duration LEFTOVER_AGE = Duration.ofHours(1); // 만드는 시간 제한(5분)보다 넉넉히 길다
    private static final Path WORK_ROOT = Path.of(System.getProperty("java.io.tmpdir"), "dool-weekly-video");

    private final ClipService clipService;
    private final CoupleRepository coupleRepository;
    private final FileStorage fileStorage;
    private final VideoMerger videoMerger;

    /** 만드는 중인 저장 이름 */
    private final Set<String> making = ConcurrentHashMap.newKeySet();
    /** 서버가 느려지지 않게 한 번에 하나씩 만든다 */
    private final ExecutorService worker = Executors.newSingleThreadExecutor(task -> new Thread(task, "weekly-video"));

    /** 만들기 시작. 이미 만들었으면 바로 READY, 만드는 중이면 그대로 MAKING */
    public WeeklyVideoResponse make(Long userId) {
        List<ClipResponse> clips = clipService.getThisWeek(userId).clips();
        if (clips.isEmpty()) {
            throw new BusinessException(ErrorCode.NO_WEEKLY_CLIPS);
        }
        String videoId = videoIdOf(clips);
        String folder = folderOf(userId);
        String key = keyOf(folder, videoId);
        synchronized (making) {
            if (making.contains(key)) {
                return WeeklyVideoResponse.making(videoId);
            }
            String url = fileStorage.find(key).orElse(null);
            if (url != null) {
                return WeeklyVideoResponse.ready(videoId, url);
            }
            if (!videoMerger.isAvailable()) {
                log.warn("ffmpeg를 찾지 못해 주간 영상을 만들 수 없음. FFMPEG_PATH를 확인하세요");
                throw new BusinessException(ErrorCode.VIDEO_MAKER_UNAVAILABLE);
            }
            making.add(key);
        }
        List<String> videoUrls = clips.stream().map(ClipResponse::videoUrl).toList();
        worker.execute(() -> run(folder, key, videoUrls));
        return WeeklyVideoResponse.making(videoId);
    }

    /** 자기 커플 폴더에서만 찾는다. 모르는 videoId와 서버가 꺼져 끊긴 것은 FAILED라서 앱이 다시 만들기를 부르면 된다 */
    public WeeklyVideoResponse get(Long userId, String videoId) {
        if (!VIDEO_ID.matcher(videoId).matches()) {
            return WeeklyVideoResponse.failed(videoId);
        }
        String key = keyOf(folderOf(userId), videoId);
        // 다 만들면 파일을 옮긴 뒤 making에서 뺀다. 그래서 making을 먼저 봐야 그 사이를 실패로 잘못 알지 않는다
        if (making.contains(key)) {
            return WeeklyVideoResponse.making(videoId);
        }
        return fileStorage.find(key)
                .map(url -> WeeklyVideoResponse.ready(videoId, url))
                .orElseGet(() -> WeeklyVideoResponse.failed(videoId));
    }

    private void run(String folder, String key, List<String> videoUrls) {
        Path workDir = null;
        try {
            deleteLeftovers();
            workDir = Files.createTempDirectory(Files.createDirectories(WORK_ROOT), "make");
            List<Path> videos = new ArrayList<>();
            for (String url : videoUrls) {
                String clipKey = fileStorage.keyOf(url).orElseThrow(() -> new IOException("모르는 영상 주소: " + url));
                videos.add(fileStorage.fetch(clipKey, workDir));
            }
            Path made = videoMerger.merge(videos, workDir);
            fileStorage.move(key, made, FileFormat.MP4.contentType());
            fileStorage.deleteOlderThan(folder, Instant.now().minus(KEEP_OLD_VIDEO), key);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (IOException | RuntimeException e) {
            log.warn("주간 영상 만들기 오류: {}", key, e);
        } finally {
            deleteWorkDir(workDir);
            making.remove(key);
        }
    }

    /** 만들다가 서버가 갑자기 꺼지면 임시 폴더가 남는다. 다음에 만들 때 치운다 */
    private static void deleteLeftovers() throws IOException {
        if (!Files.isDirectory(WORK_ROOT)) {
            return;
        }
        List<Path> dirs;
        try (Stream<Path> found = Files.list(WORK_ROOT)) {
            dirs = found.toList();
        }
        for (Path dir : dirs) {
            if (Files.getLastModifiedTime(dir).toInstant().isBefore(Instant.now().minus(LEFTOVER_AGE))) {
                deleteWorkDir(dir);
            }
        }
    }

    private static void deleteWorkDir(Path dir) {
        try {
            FileSystemUtils.deleteRecursively(dir);
        } catch (IOException e) {
            log.warn("임시 폴더를 지우지 못함: {}", dir, e);
        }
    }

    @PreDestroy
    void stop() throws InterruptedException {
        worker.shutdownNow();
        worker.awaitTermination(5, TimeUnit.SECONDS); // 임시 파일을 치울 시간
    }

    private String folderOf(Long userId) {
        Long coupleId = coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED)).getId();
        return "weekly/" + coupleId;
    }

    private static String keyOf(String folder, String videoId) {
        return folder + "/" + videoId + "." + FileFormat.MP4.savedExtension();
    }

    /** 클립 주소에 UUID가 들어 있어서 결과도 추측할 수 없다 (/files 주소는 로그인 없이 열린다) */
    private static String videoIdOf(List<ClipResponse> clips) {
        String text = VERSION + clips.stream()
                .map(clip -> "\n" + clip.id() + " " + clip.videoUrl())
                .collect(Collectors.joining());
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e); // 자바에 항상 들어 있다
        }
    }
}
