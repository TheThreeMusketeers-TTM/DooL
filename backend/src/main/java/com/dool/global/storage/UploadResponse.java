package com.dool.global.storage;

/**
 * 업로드 결과. 앱은 url을 각 기능의 API(예: 사진 질문 답의 photoUrl)에 넣어 보낸다.
 * url이 /files/...처럼 /로 시작하면 서버 주소를 앞에 붙여 쓰고, http로 시작하면 그대로 쓴다.
 */
public record UploadResponse(String url, UploadKind type, long size) {
}
