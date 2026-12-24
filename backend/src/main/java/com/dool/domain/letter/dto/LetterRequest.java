package com.dool.domain.letter.dto;

import java.time.LocalDate;

/** paper는 편지지 아이템 코드(없으면 기본), deliverOn은 도착할 날짜(없으면 바로 보냄) */
public record LetterRequest(String title, String content, String paper, LocalDate deliverOn) {
}
