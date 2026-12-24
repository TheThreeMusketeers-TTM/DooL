package com.dool.domain.notification.dto;

import java.util.List;

public record NotificationPageResponse(List<NotificationResponse> items, boolean hasNext, int unreadCount) {
}
