package com.dool.domain.qna.entity;

/** 질문 카테고리. 지난 문답 화면의 필터와 같다 */
public enum QuestionCategory {
    /** 가치관 */
    VALUES,
    /** 추억 */
    MEMORY,
    /** 일상 */
    DAILY,
    /** 사진 (type이 PHOTO인 질문) */
    PHOTO
}
