package com.dool.domain.notification.dto;

import com.dool.domain.notification.entity.Notification;
import com.dool.domain.notification.entity.NotificationType;
import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        NotificationType type,
        String message,
        Long targetId,
        LocalDateTime createdAt,
        LocalDateTime readAt) {

    public static NotificationResponse of(Notification n) {
        return new NotificationResponse(n.getId(), n.getType(), n.getMessage(), n.getTargetId(), n.getCreatedAt(),
                n.getReadAt());
    }
}
