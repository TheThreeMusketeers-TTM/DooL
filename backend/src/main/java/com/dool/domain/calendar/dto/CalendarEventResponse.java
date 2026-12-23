package com.dool.domain.calendar.dto;

import com.dool.domain.calendar.entity.CalendarCategory;
import com.dool.domain.calendar.entity.CalendarEvent;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** 공유 캘린더 일정 응답. colorCode와 editable은 조회하는 사용자 기준으로 계산된다 */
public record CalendarEventResponse(
        Long id,
        Long coupleId,
        Long creatorId,
        String creatorNickname,
        CalendarCategory category,
        String colorCode,
        String title,
        LocalDate startDate,
        LocalDate endDate,
        String memo,
        boolean editable,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static CalendarEventResponse of(CalendarEvent event, Long viewerId) {
        boolean isCreator = event.isCreatedBy(viewerId);
        return new CalendarEventResponse(
                event.getId(),
                event.getCouple().getId(),
                event.getCreator().getId(),
                event.getCreator().getNickname(),
                event.getCategory(),
                event.getCategory().colorForViewer(isCreator, event.getColorCode()),
                event.getTitle(),
                event.getStartDate(),
                event.getEndDate(),
                event.getMemo(),
                event.isEditableBy(viewerId),
                event.getCreatedAt(),
                event.getUpdatedAt());
    }
}
