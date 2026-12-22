package com.dool.domain.calendar.service;

import com.dool.domain.calendar.dto.CalendarEventRequest;
import com.dool.domain.calendar.dto.CalendarEventResponse;
import com.dool.domain.calendar.dto.MonthlyCalendarResponse;
import com.dool.domain.calendar.entity.CalendarEvent;
import com.dool.domain.calendar.repository.CalendarEventRepository;
import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 공유 캘린더 일정 서비스. 모든 요청은 로그인한 사용자의 커플에 속한 데이터만 다룬다 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CalendarEventService {

    private static final int MIN_YEAR = 1900;
    private static final int MAX_YEAR = 2100;

    private final CoupleRepository coupleRepository;
    private final CalendarEventRepository calendarEventRepository;
    private final Clock clock;

    /**
     * 월별 일정 목록 조회.
     * 해당 월과 하루라도 겹치는 연속 일정도 모두 포함하고, 개인 일정의 색상과 수정 가능 여부는 조회자 기준으로 계산한다.
     */
    public MonthlyCalendarResponse getMonthlyEvents(Long userId, int year, int month) {
        if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        Couple couple = findCouple(userId);
        YearMonth yearMonth = YearMonth.of(year, month);
        LocalDate rangeStart = yearMonth.atDay(1);
        LocalDate rangeEnd = yearMonth.atEndOfMonth();

        List<CalendarEventResponse> events = calendarEventRepository
                .findAllOverlappingRange(couple.getId(), rangeStart, rangeEnd)
                .stream()
                .map(event -> CalendarEventResponse.of(event, userId))
                .toList();
        return new MonthlyCalendarResponse(year, month, events);
    }

    /** 새 일정 등록. creator_id는 로그인한 사용자로 자동 기록된다 */
    @Transactional
    public CalendarEventResponse create(Long userId, CalendarEventRequest request) {
        Couple couple = findCouple(userId);
        validateDateRange(request);

        User creator = me(couple, userId);
        CalendarEvent event = CalendarEvent.of(
                couple,
                creator,
                request.category(),
                request.colorCode(),
                request.title(),
                request.startDate(),
                request.endDate(),
                request.memo(),
                LocalDateTime.now(clock));
        CalendarEvent saved = calendarEventRepository.save(event);
        return CalendarEventResponse.of(saved, userId);
    }

    private Couple findCouple(Long userId) {
        return coupleRepository.findByMember(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_COUPLED));
    }

    private static User me(Couple couple, Long userId) {
        return couple.getUser1().getId().equals(userId) ? couple.getUser1() : couple.getUser2();
    }

    private static void validateDateRange(CalendarEventRequest request) {
        if (request.endDate() != null && request.endDate().isBefore(request.startDate())) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
    }
}
