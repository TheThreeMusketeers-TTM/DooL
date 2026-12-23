package com.dool.domain.timelapse.dto;

import com.dool.domain.timelapse.entity.Clip;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 클립 하나.
 *
 * @param mine        내가 찍었으면 true. 앱은 이 값으로 사람별 색을 정한다
 * @param minuteOfDay 찍은 시각을 0시부터 센 분(0~1439). 24시간 시계판에서 동그라미 위치로 쓴다
 */
public record ClipResponse(
        Long id,
        boolean mine,
        Long userId,
        BigDecimal seconds,
        String videoUrl,
        LocalDateTime createdAt,
        int minuteOfDay) {

    public static ClipResponse of(Clip clip, Long myUserId) {
        Long userId = clip.getUser().getId();
        LocalDateTime createdAt = clip.getCreatedAt();
        return new ClipResponse(
                clip.getId(),
                userId.equals(myUserId),
                userId,
                clip.getSeconds(),
                clip.getVideoUrl(),
                createdAt,
                createdAt.getHour() * 60 + createdAt.getMinute());
    }
}
