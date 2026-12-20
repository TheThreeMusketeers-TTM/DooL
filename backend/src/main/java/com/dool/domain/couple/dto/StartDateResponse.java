package com.dool.domain.couple.dto;

import java.time.LocalDate;

/** 저장된 사귄 날. 비웠으면 null */
public record StartDateResponse(LocalDate startDate) {
}
