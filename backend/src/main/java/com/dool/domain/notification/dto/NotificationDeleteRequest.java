package com.dool.domain.notification.dto;

import java.util.List;

public record NotificationDeleteRequest(List<Long> ids) {
}
