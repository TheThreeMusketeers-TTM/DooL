package com.dool.domain.notification.service;

import com.dool.domain.couple.repository.CoupleRepository;
import com.dool.domain.notification.dto.NotificationPageResponse;
import com.dool.domain.notification.dto.NotificationResponse;
import com.dool.domain.notification.entity.Notification;
import com.dool.domain.notification.entity.NotificationType;
import com.dool.domain.notification.repository.NotificationRepository;
import com.dool.domain.pet.event.PetLeveledUpEvent;
import com.dool.domain.user.entity.User;
import com.dool.global.error.BusinessException;
import com.dool.global.error.ErrorCode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Limit;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotificationService {

    private static final int KEEP_DAYS = 30;
    private static final int PAGE_SIZE = 20;

    private final NotificationRepository notificationRepository;
    private final CoupleRepository coupleRepository;
    private final Clock clock;

    /** 다른 기능은 이 메서드로 알림을 보낸다. 부른 쪽 트랜잭션에 함께 묶인다 */
    @Transactional
    public void send(User receiver, NotificationType type, String message, Long targetId) {
        send(receiver, type, message, targetId, LocalDateTime.now(clock));
    }

    /** at이 앞날이면 그때부터 목록에 보인다 */
    @Transactional
    public void send(User receiver, NotificationType type, String message, Long targetId, LocalDateTime at) {
        notificationRepository.save(Notification.of(receiver, type, message, targetId, at));
    }

    /** filter는 all · unread · read, type이 없으면 모든 종류. 이어 받을 때는 마지막으로 받은 알림의 createdAt과 id를 넘긴다 */
    public NotificationPageResponse getPage(Long userId, String filter, NotificationType type, LocalDateTime beforeAt,
            Long beforeId) {
        if (!List.of("all", "unread", "read").contains(filter) || (beforeAt == null) != (beforeId == null)) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        LocalDateTime now = LocalDateTime.now(clock);
        List<Notification> found = notificationRepository.findPage(userId, now,
                type == null ? List.of(NotificationType.values()) : List.of(type),
                !filter.equals("read"), !filter.equals("unread"),
                beforeAt == null ? now : beforeAt, beforeId == null ? Long.MAX_VALUE : beforeId,
                Limit.of(PAGE_SIZE + 1));
        return new NotificationPageResponse(
                found.stream().limit(PAGE_SIZE).map(NotificationResponse::of).toList(),
                found.size() > PAGE_SIZE,
                notificationRepository.countByUserIdAndReadAtIsNullAndCreatedAtLessThanEqual(userId, now));
    }

    @Transactional
    public NotificationResponse read(Long userId, Long id) {
        LocalDateTime now = LocalDateTime.now(clock);
        Notification notification = notificationRepository
                .findByIdAndUserIdAndCreatedAtLessThanEqual(id, userId, now)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOTIFICATION_NOT_FOUND));
        notification.read(now);
        return NotificationResponse.of(notification);
    }

    @Transactional
    public void readAll(Long userId) {
        notificationRepository.readAll(userId, LocalDateTime.now(clock));
    }

    /** 남의 알림 id가 섞여 있으면 그것만 빼고 지운다 */
    @Transactional
    public void delete(Long userId, List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        notificationRepository.deleteMine(userId, ids);
    }

    @Transactional
    @EventListener
    public void onPetLeveledUp(PetLeveledUpEvent event) {
        coupleRepository.findById(event.coupleId()).ifPresent(couple -> {
            String message = "펫이 Lv." + event.level() + "이 됐어요";
            send(couple.getUser1(), NotificationType.PET, message, event.petId());
            send(couple.getUser2(), NotificationType.PET, message, event.petId());
        });
    }

    @Transactional
    @Scheduled(cron = "0 0 4 * * *", zone = "Asia/Seoul")
    public void deleteOld() {
        notificationRepository.deleteOlderThan(LocalDateTime.now(clock).minusDays(KEEP_DAYS));
    }
}
