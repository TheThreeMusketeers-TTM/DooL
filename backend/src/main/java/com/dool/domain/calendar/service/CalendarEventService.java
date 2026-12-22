package com.dool.domain.calendar.service;

import com.dool.domain.calendar.dto.CalendarEventRequest;
import com.dool.domain.calendar.dto.CalendarEventResponse;
import com.dool.domain.calendar.entity.CalendarEvent;
import com.dool.domain.calendar.repository.CalendarEventRepository;
import com.dool.domain.couple.entity.Couple;
import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 공유 캘린더 일정 서비스. 모든 요청은 로그인한 사용자의 커플에 속한 데이터만 다룬다 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CalendarEventService {

    private final CoupleRepository coupleRepository;
    private final CalendarEventRepository calendarEventRepository;
    private final Clock clock;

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
