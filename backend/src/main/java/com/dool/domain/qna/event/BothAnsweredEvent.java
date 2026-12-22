package com.dool.domain.qna.event;

import java.time.LocalDate;

/**
 * 한 질문에 두 사람이 모두 답한 순간 한 번만 나간다 (펫 경험치용). 답 고치기에는 나가지 않는다.
 * answeredOn은 둘 다 답한 날(늦게 답한 사람의 날짜, 한국 시간)이다.
 * 답 저장과 같은 트랜잭션 안에서 처리된다. 펫 경험치(A 담당)가 @EventListener로 받아서 연결한다.
 * 받는 쪽에서 예외가 나면 답 저장도 함께 취소된다.
 */
public record BothAnsweredEvent(Long coupleId, Long coupleQuestionId, Long user1Id, Long user2Id,
        LocalDate answeredOn) {
}
