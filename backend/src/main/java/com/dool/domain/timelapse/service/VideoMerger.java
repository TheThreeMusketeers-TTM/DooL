package com.dool.domain.timelapse.service;

import java.io.IOException;
import java.nio.file.Path;
import java.util.List;

/** 영상 여러 개를 순서대로 이어 하나로 만든다 */
public interface VideoMerger {

    /** 지금 이 서버에서 쓸 수 있는지 */
    boolean isAvailable();

    /**
     * @param videos  이어 붙일 영상. 읽기만 한다
     * @param workDir 만드는 동안 쓰는 폴더. 지우는 것은 부른 쪽이 한다
     * @return workDir 안에 만든 mp4
     */
    Path merge(List<Path> videos, Path workDir) throws IOException, InterruptedException;
}
