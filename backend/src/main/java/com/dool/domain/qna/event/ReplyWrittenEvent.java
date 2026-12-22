package com.dool.domain.qna.event;

/**
 * 답글을 달 때마다 한 번 나간다 (상대 알림용). receiverUserId는 답글을 단 사람의 상대다.
 * 답글 저장과 같은 트랜잭션 안에서 처리된다. 상대에게 보내는 푸시(Epic 7)가 @EventListener로 받아서 연결한다.
 * 받는 쪽에서 예외가 나면 답글 저장도 함께 취소된다.
 */
public record ReplyWrittenEvent(Long coupleId, Long coupleQuestionId, Long answerId, Long replyId,
        Long writerUserId, Long receiverUserId) {
}
