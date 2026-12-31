package com.dool.domain.auth.service;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** 지난 비밀번호 찾기 기록을 매일 새벽에 지운다 */
@Component
@RequiredArgsConstructor
public class PasswordResetScheduler {

    private final PasswordResetService passwordResetService;

    @Scheduled(cron = "0 30 4 * * *", zone = "Asia/Seoul")
    public void deleteOld() {
        passwordResetService.deleteOld();
    }
}
