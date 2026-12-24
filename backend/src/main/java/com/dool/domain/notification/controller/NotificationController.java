package com.dool.domain.notification.controller;

import com.dool.domain.notification.dto.NotificationDeleteRequest;
import com.dool.domain.notification.dto.NotificationPageResponse;
import com.dool.domain.notification.dto.NotificationResponse;
import com.dool.domain.notification.entity.NotificationType;
import com.dool.domain.notification.service.NotificationService;
import com.dool.global.auth.LoginUserId;
import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public NotificationPageResponse getPage(@LoginUserId Long userId,
            @RequestParam(defaultValue = "all") String filter,
            @RequestParam(required = false) NotificationType type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime beforeAt,
            @RequestParam(required = false) Long beforeId) {
        return notificationService.getPage(userId, filter, type, beforeAt, beforeId);
    }

    @PostMapping("/{id}/read")
    public NotificationResponse read(@LoginUserId Long userId, @PathVariable Long id) {
        return notificationService.read(userId, id);
    }

    @PostMapping("/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void readAll(@LoginUserId Long userId) {
        notificationService.readAll(userId);
    }

    @PostMapping("/delete")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@LoginUserId Long userId, @RequestBody NotificationDeleteRequest request) {
        notificationService.delete(userId, request.ids());
    }
}
