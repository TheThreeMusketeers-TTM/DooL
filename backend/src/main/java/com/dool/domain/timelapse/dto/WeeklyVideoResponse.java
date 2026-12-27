package com.dool.domain.timelapse.dto;

/**
 * 이번 주 클립을 하나로 합친 영상의 상태. MAKING이면 앱이 videoId로 다시 물어본다.
 *
 * @param url READY일 때만 있다
 */
public record WeeklyVideoResponse(String videoId, Status status, String url) {

    public enum Status { MAKING, READY, FAILED }

    public static WeeklyVideoResponse making(String videoId) {
        return new WeeklyVideoResponse(videoId, Status.MAKING, null);
    }

    public static WeeklyVideoResponse ready(String videoId, String url) {
        return new WeeklyVideoResponse(videoId, Status.READY, url);
    }

    public static WeeklyVideoResponse failed(String videoId) {
        return new WeeklyVideoResponse(videoId, Status.FAILED, null);
    }
}
