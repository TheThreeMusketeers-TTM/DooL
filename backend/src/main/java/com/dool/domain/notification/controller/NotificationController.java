package com.dool.domain.notification.controller;

import com.dool.domain.notification.dto.NotificationResponse;
import com.dool.domain.notification.service.NotificationService;
import com.dool.global.auth.LoginUserId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public List<NotificationResponse> getAll(@LoginUserId Long userId) {
        return notificationService.getAll(userId);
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
}
