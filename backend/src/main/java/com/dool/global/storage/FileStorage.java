package com.dool.global.storage;

import java.io.InputStream;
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
}
