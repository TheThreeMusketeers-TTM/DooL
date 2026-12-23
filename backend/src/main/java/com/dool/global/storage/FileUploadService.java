package com.dool.global.storage;

import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.io.IOException;
import java.io.InputStream;
import java.time.Clock;
import java.time.LocalDate;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * 사진·영상 업로드 공통 처리. 형식·크기를 검사하고, 추측할 수 없는 이름을 붙여 FileStorage에 맡긴다.
 * 사진 질문(문답), 타임랩스, 추억 사진이 같이 쓴다. 돌려준 주소만 각 기능의 DB에 저장한다.
 */
@Service
@RequiredArgsConstructor
public class FileUploadService {

    private static final String OCTET_STREAM = "application/octet-stream";

    private final FileStorage fileStorage;
    private final StorageProperties properties;
    private final Clock clock;

    public UploadResponse upload(MultipartFile file, UploadKind kind) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ErrorCode.FILE_EMPTY);
        }
        if (file.getSize() > properties.maxSizeOf(kind)) {
            throw new BusinessException(ErrorCode.FILE_TOO_LARGE);
        }
        FileFormat format = FileFormat.of(kind, extensionOf(file.getOriginalFilename()))
                .orElseThrow(() -> new BusinessException(ErrorCode.UNSUPPORTED_FILE_TYPE));
        checkContentType(file.getContentType(), kind);
        if (!format.matches(readHeader(file))) {
            throw new BusinessException(ErrorCode.UNSUPPORTED_FILE_TYPE);
        }

        String key = newKey(kind, format);
        try (InputStream in = file.getInputStream()) {
            String url = fileStorage.save(key, in, file.getSize(), format.contentType());
            return new UploadResponse(url, kind, file.getSize());
        } catch (IOException e) {
            throw new BusinessException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }

    /** 예: images/2026/12/3f2b9c1e-....jpg. 원래 파일 이름은 쓰지 않는다 */
    private String newKey(UploadKind kind, FileFormat format) {
        LocalDate today = LocalDate.now(clock);
        return "%s/%d/%02d/%s.%s".formatted(
                kind.folder(), today.getYear(), today.getMonthValue(), UUID.randomUUID(), format.savedExtension());
    }

    private static String extensionOf(String filename) {
        if (filename == null) {
            return "";
        }
        int dot = filename.lastIndexOf('.');
        return dot < 0 ? "" : filename.substring(dot + 1);
    }

    /**
     * 폰마다 HEIC 같은 형식의 Content-Type을 다르게(또는 octet-stream으로) 보내서 보조로만 본다.
     * 값이 있으면 사진은 image/, 영상은 video/로 시작해야 한다.
     */
    private static void checkContentType(String contentType, UploadKind kind) {
        if (contentType == null || contentType.isBlank() || contentType.startsWith(OCTET_STREAM)) {
            return;
        }
        if (!contentType.toLowerCase().startsWith(kind.contentTypePrefix())) {
            throw new BusinessException(ErrorCode.UNSUPPORTED_FILE_TYPE);
        }
    }

    private static byte[] readHeader(MultipartFile file) {
        try (InputStream in = file.getInputStream()) {
            return in.readNBytes(FileFormat.HEADER_LENGTH);
        } catch (IOException e) {
            throw new BusinessException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }
}
