package com.dool.domain.letter.dto;

import com.dool.domain.letter.entity.Letter;
import java.time.LocalDateTime;

/** 도착한 편지 */
public record LetterResponse(
        Long id,
        String senderNickname,
        String title,
        String content,
        String paper,
        LocalDateTime deliveredAt,
        LocalDateTime readAt) {

    public static LetterResponse of(Letter letter) {
        return new LetterResponse(letter.getId(), letter.getSender().getNickname(),
                letter.getTitle(), letter.getContent(),
                letter.getPaper() == null ? null : letter.getPaper().getCode(), letter.getDeliverAt(),
                letter.getReadAt());
    }
}
