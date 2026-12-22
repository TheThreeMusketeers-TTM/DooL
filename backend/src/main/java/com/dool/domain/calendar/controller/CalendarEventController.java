package com.dool.domain.calendar.controller;

import com.dool.domain.calendar.dto.CalendarEventRequest;
import com.dool.domain.calendar.dto.CalendarEventResponse;
import com.dool.domain.calendar.dto.MonthlyCalendarResponse;
import com.dool.domain.calendar.service.CalendarEventService;
import com.dool.global.auth.LoginUserId;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/calendar/events")
@RequiredArgsConstructor
public class CalendarEventController {

    private final CalendarEventService calendarEventService;

    /** 월별 일정 목록 조회 (year, month 기준) */
    @GetMapping
    public MonthlyCalendarResponse getMonthlyEvents(
            @LoginUserId Long userId,
            @RequestParam(required = false) String year,
            @RequestParam(required = false) String month) {
        int parsedYear = parseRequiredInt(year);
        int parsedMonth = parseRequiredInt(month);
        return calendarEventService.getMonthlyEvents(userId, parsedYear, parsedMonth);
    }

    /** 일정 등록 */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CalendarEventResponse create(
            @LoginUserId Long userId,
            @Valid @RequestBody CalendarEventRequest request) {
        return calendarEventService.create(userId, request);
    }

    private static int parseRequiredInt(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        try {
            return Integer.parseInt(raw.trim());
        } catch (NumberFormatException e) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
    }
}
