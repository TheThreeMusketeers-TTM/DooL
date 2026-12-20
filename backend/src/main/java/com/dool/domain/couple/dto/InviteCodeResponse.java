package com.dool.domain.couple.dto;

import com.dool.domain.couple.entity.InviteCode;
import java.time.LocalDateTime;

/** 내 초대 코드와 남은 시간(초) */
public record InviteCodeResponse(String code, LocalDateTime expiresAt, long remainingSeconds) {

    public static InviteCodeResponse of(InviteCode inviteCode, LocalDateTime now) {
        return new InviteCodeResponse(
                inviteCode.getCode(), inviteCode.getExpiresAt(), inviteCode.remainingSeconds(now));
    }
}
