package com.dool.domain.timelapse.event;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 클립을 올릴 때마다 한 번 나간다. 펫 경험치를 줄지·얼마 줄지는 아직 정하지 않아서, 펫 쪽이 정해지면 @EventListener로 받아서 연결한다.
 * 클립 저장과 같은 트랜잭션 안에서 처리된다. 받는 쪽에서 예외가 나면 클립 저장도 함께 취소된다.
 */
public record ClipUploadedEvent(Long coupleId, Long clipId, Long uploadedUserId, Long partnerUserId,
                                BigDecimal seconds, LocalDateTime createdAt) {
}
