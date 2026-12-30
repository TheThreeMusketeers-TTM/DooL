package com.dool.domain.pet.service;

/** 펫 성장 규칙. 앱 petGrowth.js와 같은 숫자를 쓰니 바꾸면 같이 바꾼다 */
public final class PetGrowth {

    public static final int MAX_LEVEL = 5;
    public static final int STROKES_PER_DAY = 3;
    public static final int SNACK_FEEDS_PER_DAY = 5;
    /** 돌보는 펫 말고 방에 함께 살 수 있는 수 */
    public static final int MAX_COMPANIONS = 2;
    public static final int STROKE_EXP = 5;
    public static final int SNACK_EXP = 20;
    public static final int NAME_MAX_LENGTH = 8;

    // 이 레벨에서 다음 레벨까지 필요한 경험치 (인덱스 = 레벨)
    private static final int[] EXP_TO_NEXT = {0, 90, 700, 1500, 3000};

    private PetGrowth() {
    }

    /** 다 큰 펫(Lv5)은 0 */
    public static int expToNext(int level) {
        return level >= MAX_LEVEL ? 0 : EXP_TO_NEXT[level];
    }
}
