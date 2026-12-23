package com.dool.global.storage;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** 사진·영상 업로드. multipart/form-data의 file 칸으로 보낸다. /api/** 라서 로그인 토큰이 있어야 올릴 수 있다 */
@RestController
@RequestMapping("/api/files")
@RequiredArgsConstructor
public class FileUploadController {

    private final FileUploadService fileUploadService;

    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public UploadResponse uploadImage(@RequestPart(value = "file", required = false) MultipartFile file) {
        return fileUploadService.upload(file, UploadKind.IMAGE);
    }

    @PostMapping(value = "/videos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public UploadResponse uploadVideo(@RequestPart(value = "file", required = false) MultipartFile file) {
        return fileUploadService.upload(file, UploadKind.VIDEO);
    }
}
