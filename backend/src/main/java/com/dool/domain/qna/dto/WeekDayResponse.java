package com.dool.domain.qna.dto;

import java.time.DayOfWeek;
import java.time.LocalDate;

/** 이번 주 동그라미 하나. bothAnswered면 채우고, today면 앱이 점선으로 그린다 */
public record WeekDayResponse(LocalDate date, DayOfWeek dayOfWeek, boolean bothAnswered, boolean today) {
}
