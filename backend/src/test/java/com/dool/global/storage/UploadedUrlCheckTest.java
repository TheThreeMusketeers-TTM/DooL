package com.dool.global.storage;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

/** 업로드 주소 검사 FileUploadService.isUploadedUrl (DL-51). 테스트 설정의 url-prefix는 /files */
@SpringBootTest
class UploadedUrlCheckTest {

    private static final String UUID = "3f2b9c1e-1a2b-4c3d-8e9f-0123456789ab";

    @Autowired
    private FileUploadService fileUploadService;

    @Test
    void 업로드_API가_만든_모양의_주소는_통과한다() {
        assertThat(fileUploadService.isUploadedUrl("/files/videos/2026/12/" + UUID + ".mp4", UploadKind.VIDEO)).isTrue();
        assertThat(fileUploadService.isUploadedUrl("/files/videos/2026/01/" + UUID + ".mov", UploadKind.VIDEO)).isTrue();
        assertThat(fileUploadService.isUploadedUrl("/files/images/2026/12/" + UUID + ".jpg", UploadKind.IMAGE)).isTrue();
        assertThat(fileUploadService.isUploadedUrl("/files/images/2026/12/" + UUID + ".heic", UploadKind.IMAGE)).isTrue();
    }

    @Test
    void 종류_폴더가_다르면_거부한다() {
        assertThat(fileUploadService.isUploadedUrl("/files/images/2026/12/" + UUID + ".jpg", UploadKind.VIDEO)).isFalse();
        assertThat(fileUploadService.isUploadedUrl("/files/videos/2026/12/" + UUID + ".mp4", UploadKind.IMAGE)).isFalse();
        assertThat(fileUploadService.isUploadedUrl("/files/others/2026/12/" + UUID + ".mp4", UploadKind.VIDEO)).isFalse();
    }

    @Test
    void 점_두_개가_있으면_거부한다() {
        assertThat(fileUploadService.isUploadedUrl("/files/videos/../videos/2026/12/" + UUID + ".mp4", UploadKind.VIDEO))
                .isFalse();
        assertThat(fileUploadService.isUploadedUrl("/files/../files/videos/2026/12/" + UUID + ".mp4", UploadKind.VIDEO))
                .isFalse();
    }

    @Test
    void 저장소_주소가_아니면_거부한다() {
        String key = "videos/2026/12/" + UUID + ".mp4";
        assertThat(fileUploadService.isUploadedUrl("https://example.com/files/" + key, UploadKind.VIDEO)).isFalse();
        assertThat(fileUploadService.isUploadedUrl("/other/" + key, UploadKind.VIDEO)).isFalse();
        assertThat(fileUploadService.isUploadedUrl(key, UploadKind.VIDEO)).isFalse();
        assertThat(fileUploadService.isUploadedUrl(null, UploadKind.VIDEO)).isFalse();
    }

    @Test
    void 이름_모양이_다르면_거부한다() {
        assertThat(fileUploadService.isUploadedUrl("/files/videos/" + UUID + ".mp4", UploadKind.VIDEO)).isFalse();
        assertThat(fileUploadService.isUploadedUrl("/files/videos/2026/12/clip.mp4", UploadKind.VIDEO)).isFalse();
        assertThat(fileUploadService.isUploadedUrl("/files/videos/2026/12/" + UUID + ".MP4", UploadKind.VIDEO)).isFalse();
        assertThat(fileUploadService.isUploadedUrl("/files/videos/2026/12/" + UUID + ".exe", UploadKind.VIDEO)).isFalse();
        assertThat(fileUploadService.isUploadedUrl("/files/videos/2026/12/" + UUID + ".mp4?x=1", UploadKind.VIDEO))
                .isFalse();
        assertThat(fileUploadService.isUploadedUrl("/files/videos/2026/12/a/" + UUID + ".mp4", UploadKind.VIDEO))
                .isFalse();
    }
}
