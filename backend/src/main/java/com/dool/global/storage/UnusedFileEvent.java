package com.dool.global.storage;

/**
 * 업로드한 파일을 이제 쓰지 않을 때 보낸다. 주소 하나에 한 번씩, DB를 바꾸는 트랜잭션 안에서 보낸다.
 * DB 저장이 성공한 뒤에 {@link UnusedFileCleaner}가 파일을 지운다. 저장이 취소되면 지우지 않는다.
 *
 * @param url 업로드 API가 돌려준 주소. 예: /files/images/2026/12/xxx.jpg
 */
public record UnusedFileEvent(String url) {
}
