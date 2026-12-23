package com.dool.domain.calendar.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 공유 캘린더 일정 카테고리.
 * 개인 일정(PERSONAL)은 작성자 화면에서 노랑, 상대방 화면에서 살구색으로 구분해 보여 준다.
 */
@Getter
@RequiredArgsConstructor
public enum CalendarCategory {
    /** 데이트 */
    DATE("#A1CE5D"),
    /** 개인 일정 (내 일정 기준색) */
    PERSONAL("#F5C451"),
    /** 기념일 */
    ANNIVERSARY("#E98AA6"),
    /** 여행 */
    TRAVEL("#64B5F6"),
    /** 기타 */
    ETC("#7C69C4");

    public static final String PARTNER_PERSONAL_COLOR = "#FF9E7D";

    private final String defaultColor;

    /** 조회하는 사람 기준으로 표시할 색상. 상대방이 만든 개인 일정만 살구색으로 구분한다 */
    public String colorForViewer(boolean isCreator, String storedColorCode) {
        if (this == PERSONAL) {
            return isCreator ? defaultColor : PARTNER_PERSONAL_COLOR;
        }
        return (storedColorCode == null || storedColorCode.isBlank()) ? defaultColor : storedColorCode;
    }
}
