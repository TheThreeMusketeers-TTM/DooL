package com.dool.domain.timelapse.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * 이번 주(한국 시간 월요일 0시~다음 주 월요일 0시) 두 사람이 찍은 클립, 찍은 순서대로.
 * 주간 몰아보기는 앱이 이 순서대로 이어서 재생한다.
 *
 * @param startDate    이번 주 월요일
 * @param endDate      이번 주 일요일
 * @param totalSeconds 클립 길이 합(초)
 */
public record WeekClipsResponse(
        LocalDate startDate,
        LocalDate endDate,
        int count,
        BigDecimal totalSeconds,
        List<ClipResponse> clips) {
}
