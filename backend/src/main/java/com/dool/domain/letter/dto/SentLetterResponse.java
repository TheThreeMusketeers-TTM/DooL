package com.dool.domain.letter.dto;

import java.time.LocalDateTime;

public record SentLetterResponse(Long id, LocalDateTime deliverAt) {
}
