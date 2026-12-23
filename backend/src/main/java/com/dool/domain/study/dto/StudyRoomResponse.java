package com.dool.domain.study.dto;

/** 공부방의 두 사람. sessionSeconds는 지금 타이머가 흐른 시간이고 공부 중이 아니면 0 */
public record StudyRoomResponse(Member me, Member partner) {

    public record Member(Long userId, String nickname, boolean studying, long sessionSeconds, long todaySeconds) {
    }
}
