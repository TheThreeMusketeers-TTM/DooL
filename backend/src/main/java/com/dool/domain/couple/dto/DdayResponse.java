package com.dool.domain.couple.dto;

import com.dool.domain.couple.entity.Couple;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * 바뀐 디데이. dday는 사귄 날을 1일째로 센 오늘의 일수라서 앱의 "D+N"과 같고,
 * 사귄 날이 비어 있으면 null이다. ddayTitle이 null이면 앱이 기본 이름을 보여준다.
 */
public record DdayResponse(LocalDate startDate, Long dday, String ddayTitle) {

    public static DdayResponse of(Couple couple, LocalDate today) {
        LocalDate startDate = couple.getStartDate();
        Long dday = startDate == null ? null : ChronoUnit.DAYS.between(startDate, today) + 1;
        return new DdayResponse(startDate, dday, couple.getDdayTitle());
    }
}
