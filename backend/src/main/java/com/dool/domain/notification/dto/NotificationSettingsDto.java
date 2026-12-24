package com.dool.domain.notification.dto;

import com.dool.domain.notification.entity.NotificationType;
import java.time.LocalTime;
import java.util.Map;

/** 조회 응답과 변경 요청이 같은 모양이다. quietStart·quietEnd가 비면 방해 금지를 쓰지 않는다 */
public record NotificationSettingsDto(
        Boolean pushOn,
        LocalTime quietStart,
        LocalTime quietEnd,
        Map<NotificationType, Boolean> types) {
}
