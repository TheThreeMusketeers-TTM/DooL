package com.dool.domain.reward.service;

import java.util.Map;

/** 보상 숫자. 밸런스를 바꿀 때는 여기만 고친다 */
public final class RewardRules {

    public static final int MISSION_SNACKS = 1;
    public static final int BOTH_COMPLETED_COINS = 20;
    public static final int STREAK_DAYS = 7;
    public static final int STREAK_COINS = 60;

    private static final Map<Integer, Integer> LEVEL_UP_COINS = Map.of(2, 30, 3, 50, 4, 80, 5, 150);

    private RewardRules() {
    }

    public static int levelUpCoins(int level) {
        return LEVEL_UP_COINS.getOrDefault(level, 0);
    }
}
