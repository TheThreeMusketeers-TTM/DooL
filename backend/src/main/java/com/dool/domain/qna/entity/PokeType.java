package com.dool.domain.qna.entity;

/** 콕 찌르기를 보낸 곳. pokes 테이블은 문답과 공부방이 같이 쓴다 */
public enum PokeType {
    /** 1일 1문답. couple_question_id가 있다 */
    QNA,
    /** 공부방. couple_question_id가 없다 */
    STUDY
}
