package com.dool.global.storage;

import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Optional;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * 서버 폴더(storage.local-dir)에 저장한다. 개발용 기본 저장소.
 * 저장한 파일은 StorageConfig가 {urlPrefix}/** 주소로 열어 준다.
 */
@Component
@ConditionalOnProperty(prefix = "storage", name = "type", havingValue = "local", matchIfMissing = true)
public class LocalFileStorage implements FileStorage {

    private final Path root;
    private final String urlPrefix;

    public LocalFileStorage(StorageProperties properties) {
        this.root = rootOf(properties);
        this.urlPrefix = trimTrailingSlash(properties.urlPrefix());
    }

    @Override
    public String save(String key, InputStream in, long size, String contentType) {
        Path target = root.resolve(key).normalize();
        if (!target.startsWith(root)) {
            // key는 서버가 만들지만, 혹시라도 업로드 폴더 밖에 쓰지 않도록 막는다
            throw new BusinessException(ErrorCode.FILE_UPLOAD_FAILED);
        }
        try {
            Files.createDirectories(target.getParent());
            Files.copy(in, target);
        } catch (IOException e) {
            throw new BusinessException(ErrorCode.FILE_UPLOAD_FAILED);
        }
        return urlPrefix + "/" + key;
    }

    @Override
    public Optional<String> keyOf(String url) {
        String start = urlPrefix + "/";
        if (url == null || !url.startsWith(start)) {
            return Optional.empty();
        }
        return Optional.of(url.substring(start.length()));
    }

    static Path rootOf(StorageProperties properties) {
        return Paths.get(properties.localDir()).toAbsolutePath().normalize();
    }

    static String trimTrailingSlash(String prefix) {
        return prefix.endsWith("/") ? prefix.substring(0, prefix.length() - 1) : prefix;
    }
}
