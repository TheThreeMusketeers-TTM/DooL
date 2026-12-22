package com.dool.domain.qna.dto;

import java.util.List;

/**
 * 지난 문답. answeredTogetherCount(♡212)는 둘 다 답한 질문 수로, 필터와 상관없이 전체를 센다.
 * items는 한 명 이상 답한 질문만, 최신순(번호 큰 것부터)으로 카테고리·연도 필터를 적용한 결과다
 */
public record QnaHistoryResponse(int answeredTogetherCount, List<QnaHistoryItemResponse> items) {
}
