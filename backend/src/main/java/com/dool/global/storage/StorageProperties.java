package com.dool.global.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.unit.DataSize;

/**
 * 파일 저장 설정 (application.yml의 storage.*, 값은 환경 변수로 바꾼다)
 *
 * @param type         저장소 종류. 지금은 local(서버 폴더)만 있다
 * @param localDir     서버 폴더 저장 위치. 깃에 올라가지 않게 .gitignore에 uploads/가 있다
 * @param urlPrefix    저장된 파일 주소 앞부분. 기본 /files → /files/images/2026/12/xxx.jpg
 * @param maxImageSize 사진 최대 크기
 * @param maxVideoSize 영상 최대 크기. spring.servlet.multipart.max-file-size보다 크면 안 된다
 */
@ConfigurationProperties("storage")
public record StorageProperties(
        String type,
        String localDir,
        String urlPrefix,
        DataSize maxImageSize,
        DataSize maxVideoSize) {

    public long maxSizeOf(UploadKind kind) {
        return switch (kind) {
            case IMAGE -> maxImageSize.toBytes();
            case VIDEO -> maxVideoSize.toBytes();
        };
    }
}
