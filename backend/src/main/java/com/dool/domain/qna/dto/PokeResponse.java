package com.dool.domain.qna.dto;

/** 콕 찌르기 결과. 오늘(한국 시간) 문답에서 보낸 수와 남은 수 */
public record PokeResponse(int sentToday, int remainingToday) {
}
