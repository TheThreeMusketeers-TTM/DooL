package com.dool.domain.couple.event;

/**
 * 커플이 연결됐을 때 한 번 나간다. 연결과 같은 트랜잭션 안에서 처리된다.
 * 펫 알 지급([Issue 2-3] DL-18)은 이 이벤트를 @EventListener로 받아서 만든다.
 * 받는 쪽에서 예외가 나면 커플 연결도 함께 취소된다.
 */
public record CoupleConnectedEvent(Long coupleId, Long user1Id, Long user2Id) {
}
