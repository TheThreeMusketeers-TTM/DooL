package com.dool.domain.qna.dto;

import java.util.List;

/**
 * 연속 기록 카드. streakDays는 "같이 답한 지 n일째"의 n이고 끊겼으면 0이다.
 * week는 이번 주 월요일부터 일요일까지 7개다
 */
public record StreakResponse(int streakDays, List<WeekDayResponse> week) {
}
