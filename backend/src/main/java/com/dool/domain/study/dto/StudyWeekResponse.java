package com.dool.domain.study.dto;

import java.time.LocalDate;
import java.util.List;

/** 이번 주 공부 현황. dailySeconds는 weekStart(월요일)부터 일요일까지 7칸 */
public record StudyWeekResponse(LocalDate weekStart, LocalDate today, Member me, Member partner) {

    public record Member(Long userId, String nickname, List<Long> dailySeconds, long totalSeconds, int streakDays) {
    }
}
