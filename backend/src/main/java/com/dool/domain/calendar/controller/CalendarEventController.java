package com.dool.domain.calendar.controller;

import com.dool.domain.calendar.dto.CalendarEventRequest;
import com.dool.domain.calendar.dto.CalendarEventResponse;
import com.dool.domain.calendar.service.CalendarEventService;
import com.dool.global.auth.LoginUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/calendar/events")
@RequiredArgsConstructor
public class CalendarEventController {

    private final CalendarEventService calendarEventService;

    /** 일정 등록 */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CalendarEventResponse create(
            @LoginUserId Long userId,
            @Valid @RequestBody CalendarEventRequest request) {
        return calendarEventService.create(userId, request);
    }
}
