package com.dool.domain.reward.dto;

import java.time.LocalDate;
import java.util.List;

/** week는 오래된 날부터 오늘까지 7일 */
public record StreakRewardResponse(
        int streak, int daysToBonus, int bonusCoins, int dailyCoins, List<Day> week) {

    public record Day(LocalDate date, boolean me, boolean partner) {
    }
}
