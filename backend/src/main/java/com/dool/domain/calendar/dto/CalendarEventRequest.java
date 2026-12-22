package com.dool.domain.calendar.dto;

import com.dool.domain.calendar.entity.CalendarCategory;
import com.dool.domain.calendar.entity.CalendarEvent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * 공유 캘린더 일정 등록·수정 요청.
 *
 * <ul>
 *   <li>title: 필수, 1~30자 (공백만 불가)</li>
 *   <li>startDate: 필수, "YYYY-MM-DD" 형식</li>
 *   <li>endDate: 선택, 단일 일정이면 생략하거나 null (startDate보다 빠를 수 없음)</li>
 *   <li>category: 필수 (DATE, PERSONAL, ANNIVERSARY, TRAVEL, ETC)</li>
 *   <li>colorCode: 선택, "#RRGGBB" 형식 (생략하면 카테고리 기본색 적용)</li>
 *   <li>memo: 선택, 최대 80자</li>
 * </ul>
 */
public record CalendarEventRequest(
        @NotBlank @Size(max = CalendarEvent.MAX_TITLE_LENGTH) String title,
        @NotNull LocalDate startDate,
        LocalDate endDate,
        @NotNull CalendarCategory category,
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String colorCode,
        @Size(max = CalendarEvent.MAX_MEMO_LENGTH) String memo) {
}
