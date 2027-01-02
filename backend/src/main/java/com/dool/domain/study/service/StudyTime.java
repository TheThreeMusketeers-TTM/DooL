package com.dool.domain.study.service;

import com.dool.domain.study.entity.StudySession;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** 기록에서 공부 시간을 계산한다. 자정을 넘긴 기록은 날짜별로 나눠 센다 */
final class StudyTime {

    private StudyTime() {
    }

    static long secondsOn(List<StudySession> sessions, LocalDate day, LocalDateTime now) {
        LocalDateTime from = day.atStartOfDay();
        LocalDateTime to = from.plusDays(1);
        Duration total = Duration.ZERO;
        for (StudySession s : sessions) {
            LocalDateTime start = s.getStartedAt().isAfter(from) ? s.getStartedAt() : from;
            LocalDateTime end = endOf(s, now).isBefore(to) ? endOf(s, now) : to;
            if (end.isAfter(start)) {
                total = total.plus(Duration.between(start, end));
            }
        }
        return total.toSeconds();
    }

    /** 오늘까지 이어서 공부한 날 수. 오늘 아직 안 했으면 어제까지를 센다 */
    static int streakDays(List<StudySession> sessions, LocalDateTime now) {
        Set<LocalDate> days = new HashSet<>();
        for (StudySession s : sessions) {
            LocalDateTime end = endOf(s, now);
            if (Duration.between(s.getStartedAt(), end).toSeconds() == 0) {
                continue;
            }
            for (LocalDate d = s.getStartedAt().toLocalDate(); d.atStartOfDay().isBefore(end); d = d.plusDays(1)) {
                days.add(d);
            }
        }
        LocalDate day = now.toLocalDate();
        if (!days.contains(day)) {
            day = day.minusDays(1);
        }
        int streak = 0;
        while (days.contains(day)) {
            streak++;
            day = day.minusDays(1);
        }
        return streak;
    }

    private static LocalDateTime endOf(StudySession session, LocalDateTime now) {
        return session.getEndedAt() == null ? now : session.getEndedAt();
    }
}
