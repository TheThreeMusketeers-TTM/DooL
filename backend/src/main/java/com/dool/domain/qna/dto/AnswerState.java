package com.dool.domain.qna.dto;

/** 질문 하나의 답 상태 (지난 문답 목록의 둘 다 / 나만 / 상대만). 아무도 안 답한 질문은 목록에 나오지 않는다 */
public enum AnswerState {
    /** 둘 다 답함 */
    BOTH,
    /** 나만 답함 */
    ME_ONLY,
    /** 상대만 답함 */
    PARTNER_ONLY
}
