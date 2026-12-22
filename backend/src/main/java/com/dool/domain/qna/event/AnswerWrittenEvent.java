package com.dool.domain.qna.event;

/**
 * 누가 새 답을 썼을 때마다 한 번 나간다 (상대 알림용). 답 고치기에는 나가지 않는다.
 * 두 번째 사람이 답할 때도 나가고, 그때는 {@link BothAnsweredEvent}도 이어서 나간다.
 * 답 저장과 같은 트랜잭션 안에서 처리된다. 상대에게 보내는 푸시(Epic 7)가 @EventListener로 받아서 연결한다.
 * 받는 쪽에서 예외가 나면 답 저장도 함께 취소된다.
 */
public record AnswerWrittenEvent(Long coupleId, Long coupleQuestionId, Long answeredUserId, Long partnerUserId) {
}
