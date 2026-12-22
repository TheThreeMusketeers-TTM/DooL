package com.dool.domain.qna.event;

import com.dool.domain.qna.entity.PokeType;

/**
 * 콕 찌르기를 저장할 때마다 한 번 나간다 (받는 사람 알림용).
 * 문답(QNA)이면 coupleQuestionId가 있고, 공부방(STUDY)에서 같은 이벤트를 쓰면 null로 보내면 된다.
 * 콕 찌르기 저장과 같은 트랜잭션 안에서 처리된다. 푸시(Epic 7)가 @EventListener로 받아서 연결한다.
 * 받는 쪽에서 예외가 나면 콕 찌르기 저장도 함께 취소된다.
 */
public record PokeSentEvent(PokeType type, Long coupleId, Long coupleQuestionId, Long senderUserId,
        Long receiverUserId) {
}
