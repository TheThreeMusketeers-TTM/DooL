package com.dool.domain.timelapse.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 오늘(한국 시간 0시~다음 날 0시) 두 사람이 찍은 클립, 찍은 순서대로.
 *
 * @param now 지금 시각(한국 시간). 시계판의 지금 시각 바늘에 쓴다
 */
public record TodayClipsResponse(
        LocalDate date,
        LocalDateTime now,
        int myCount,
        int partnerCount,
        List<ClipResponse> clips) {
}
