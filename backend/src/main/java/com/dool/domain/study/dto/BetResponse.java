package com.dool.domain.study.dto;

import com.dool.domain.study.entity.StudyBet;
import java.time.LocalDate;

/** 이번 주와 지난주 내기. 정한 적이 없는 주는 null */
public record BetResponse(LocalDate weekStart, Week thisWeek, Week lastWeek) {

    /** settled인데 loserId가 null이면 비긴 것이다 */
    public record Week(String content, boolean settled, Long loserId) {

        public static Week of(StudyBet bet) {
            return new Week(bet.getContent(), bet.getSettledAt() != null,
                    bet.getLoser() == null ? null : bet.getLoser().getId());
        }
    }
}
