package com.dool.global.storage;

/** 올릴 수 있는 파일 종류. 저장 폴더 이름과 크기 한도가 다르다 */
public enum UploadKind {
    IMAGE("images", "image/"),
    VIDEO("videos", "video/");

    private final String folder;
    private final String contentTypePrefix;

    UploadKind(String folder, String contentTypePrefix) {
        this.folder = folder;
        this.contentTypePrefix = contentTypePrefix;
    }

    public String folder() {
        return folder;
    }

    public String contentTypePrefix() {
        return contentTypePrefix;
    }
}
