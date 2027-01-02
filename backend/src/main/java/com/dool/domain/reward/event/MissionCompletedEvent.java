package com.dool.domain.reward.event;

/** 한 사람이 오늘의 미션을 끝냈다. 미션 쪽에서 같은 트랜잭션 안에서 발행하면 보상이 지급된다 */
public record MissionCompletedEvent(Long coupleId, Long userId, boolean partnerDone) {
}
