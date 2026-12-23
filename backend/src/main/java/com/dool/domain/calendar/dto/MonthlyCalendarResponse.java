package com.dool.domain.calendar.dto;

import java.util.List;

/** 월별 공유 캘린더 일정 목록 응답 */
public record MonthlyCalendarResponse(
        int year,
        int month,
        List<CalendarEventResponse> events) {
}
