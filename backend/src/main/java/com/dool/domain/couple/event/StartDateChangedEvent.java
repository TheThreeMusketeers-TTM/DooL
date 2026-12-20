package com.dool.domain.couple.event;

import java.time.LocalDate;

/**
 * 사귄 날이 바뀌었을 때 한 번 나간다. 수정과 같은 트랜잭션 안에서 처리된다.
 * 상대에게 보내는 알림(Epic 7)이 이 이벤트를 @EventListener로 받아서 연결한다.
 * 지금은 받는 곳이 없다.
 */
public record StartDateChangedEvent(Long coupleId, Long changedByUserId, Long partnerUserId, LocalDate startDate) {
}
