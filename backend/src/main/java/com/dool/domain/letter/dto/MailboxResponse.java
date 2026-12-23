package com.dool.domain.letter.dto;

import java.time.LocalDate;
import java.util.List;

/** 우체통. unread 새 편지, coming 곧 도착할 편지(내용 없음), read 읽은 편지 */
public record MailboxResponse(List<LetterResponse> unread, List<Coming> coming, List<LetterResponse> read) {

    public record Coming(Long id, String senderNickname, LocalDate deliverOn, long daysLeft) {
    }
}
