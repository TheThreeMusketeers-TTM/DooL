package com.dool.global.storage;

import jakarta.annotation.PreDestroy;
import jakarta.persistence.EntityManager;
import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * 안 쓰게 된 업로드 파일을 DB 저장이 끝난 뒤 다른 스레드에서 지운다.
 * 지우지 못해도 이미 끝난 요청은 그대로 성공이고, 로그만 남긴다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UnusedFileCleaner {

    /** 업로드한 주소를 저장하는 곳 전부. 새로 생기면 여기에 더한다. 빠지면 쓰고 있는 파일을 지울 수 있다 */
    private static final List<String> COUNT_QUERIES = List.of(
            "select count(a) from Answer a where a.photoUrl = :url",
            "select count(c) from Clip c where c.videoUrl = :url",
            "select count(p) from TravelPhoto p where p.photoUrl = :url",
            "select count(b) from QnaBookCover b where b.coverPhotoUrl = :url");

    private final FileStorage fileStorage;
    private final FileUploadService fileUploadService;
    private final EntityManager entityManager;
    private final ExecutorService worker = Executors.newSingleThreadExecutor(task -> new Thread(task, "unused-file"));

    @TransactionalEventListener
    public void onUnused(UnusedFileEvent event) {
        worker.execute(() -> deleteIfUnused(event.url()));
    }

    private void deleteIfUnused(String url) {
        try {
            if (!isUploaded(url) || isUsed(url)) {
                return;
            }
            String key = fileStorage.keyOf(url).orElseThrow();
            fileStorage.delete(key);
        } catch (IOException | RuntimeException e) {
            log.warn("안 쓰는 파일을 지우지 못함: {}", url, e);
        }
    }

    /** 업로드 API가 만든 주소만 지운다. 주간 영상(weekly/)이나 모르는 주소는 건드리지 않는다 */
    private boolean isUploaded(String url) {
        return Arrays.stream(UploadKind.values()).anyMatch(kind -> fileUploadService.isUploadedUrl(url, kind));
    }

    private boolean isUsed(String url) {
        return COUNT_QUERIES.stream().anyMatch(query ->
                entityManager.createQuery(query, Long.class).setParameter("url", url).getSingleResult() > 0);
    }

    @PreDestroy
    void stop() throws InterruptedException {
        worker.shutdown();
        worker.awaitTermination(5, TimeUnit.SECONDS);
    }
}
