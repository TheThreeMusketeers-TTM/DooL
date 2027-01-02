package com.dool.global.storage;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Optional;

/**
 * 파일을 실제로 보관하는 곳. 지금은 서버 폴더(LocalFileStorage)이고, S3로 바꿀 때는 이 인터페이스를 구현한 클래스만 새로 만든다.
 * 형식·크기 검사와 파일 이름 정하기는 FileUploadService가 하므로 구현체는 받은 그대로 저장만 한다.
 */
public interface FileStorage {

    /**
     * @param key         저장할 이름. 예: images/2026/12/0b4e....jpg ('/'로 폴더를 나눈다)
     * @param in          파일 내용
     * @param size        바이트 수
     * @param contentType 예: image/jpeg
     * @return 앱이 파일을 열 수 있는 주소. DB에는 이 주소만 저장한다
     */
    String save(String key, InputStream in, long size, String contentType);

    /**
     * save가 돌려준 주소에서 저장 이름(key)을 꺼낸다. 이 저장소의 주소 형식이 아니면 빈 값.
     * 주소 모양은 저장소마다 달라서(서버 폴더는 /files/..., S3는 https://...) 구현체가 정한다.
     */
    Optional<String> keyOf(String url);

    /** 이 이름으로 저장된 파일이 있으면 그 주소 */
    Optional<String> find(String key);

    /**
     * 서버가 파일 내용을 직접 읽어야 할 때 쓴다 (예: 영상 합치기). 돌려준 파일은 읽기만 한다.
     *
     * @param workDir 저장소가 서버 밖(S3 등)이면 여기에 내려받는다. 서버 폴더면 복사하지 않고 원본 위치를 돌려준다
     */
    Path fetch(String key, Path workDir) throws IOException;

    /** 서버가 만든 파일을 저장소로 옮긴다. 같은 이름이 있으면 바꾼다. 돌려주는 값은 save와 같다 */
    String move(String key, Path file, String contentType) throws IOException;

    /** folder 바로 아래에서 time보다 먼저 저장된 파일을 지운다. keepKey는 남긴다 */
    void deleteOlderThan(String folder, Instant time, String keepKey) throws IOException;

    /** 이 이름의 파일 하나를 지운다. 파일이 없으면 아무 일도 하지 않는다 */
    void delete(String key) throws IOException;
}
