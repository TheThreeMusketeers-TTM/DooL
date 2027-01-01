package com.dool.domain.reward.service;

import com.dool.domain.reward.entity.MissionCompletion;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/** 둘 다 미션을 끝낸 날이 며칠째 이어지는지 센다 */
final class Streak {

    private Streak() {
    }

    static Set<LocalDate> bothDays(List<MissionCompletion> completions) {
        return completions.stream()
                .collect(Collectors.groupingBy(MissionCompletion::getCompletedOn, Collectors.counting()))
                .entrySet().stream()
                .filter(e -> e.getValue() >= 2)
                .map(e -> e.getKey())
                .collect(Collectors.toSet());
    }

    /** 오늘을 아직 못 채웠으면 어제까지 이어진 날을 센다 */
    static int count(Set<LocalDate> bothDays, LocalDate today) {
        LocalDate day = bothDays.contains(today) ? today : today.minusDays(1);
        int streak = 0;
        while (bothDays.contains(day)) {
            streak++;
            day = day.minusDays(1);
        }
        return streak;
    }
}
