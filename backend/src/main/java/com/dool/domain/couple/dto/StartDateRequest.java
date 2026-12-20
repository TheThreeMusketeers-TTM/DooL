package com.dool.domain.couple.dto;

import java.time.LocalDate;

/**
 * 연결 전 사귄 날 저장 요청. "2025-03-01" 형식.
 * null이거나 빼고 보내면 비운다("나중에 정하기").
 */
public record StartDateRequest(LocalDate startDate) {
}
