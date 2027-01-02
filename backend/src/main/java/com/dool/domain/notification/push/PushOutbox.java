package com.dool.domain.notification.push;

import com.dool.domain.notification.entity.Notification;
import com.dool.domain.notification.entity.NotificationSetting;
import com.dool.domain.notification.entity.NotificationType;
import com.dool.domain.notification.repository.NotificationRepository;
import com.dool.domain.notification.repository.NotificationSettingRepository;
import com.dool.domain.notification.repository.NotificationTypeSettingRepository;
import com.dool.domain.notification.repository.PushTokenRepository;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** 아직 푸시를 처리하지 않은 알림 중 보낼 때가 된 것을 꺼낸다 */
@Component
@RequiredArgsConstructor
class PushOutbox {

    // 서버가 오래 꺼져 있었다면 지난 알림까지 한꺼번에 울리지 않는다
    private static final int STALE_HOURS = 1;

    private final NotificationRepository notificationRepository;
    private final NotificationSettingRepository settingRepository;
    private final NotificationTypeSettingRepository typeSettingRepository;
    private final PushTokenRepository pushTokenRepository;
    private final Clock clock;

    /** 꺼낸 알림은 보내든 거르든 처리한 것으로 표시해서 한 번만 다룬다 */
    @Transactional
    public List<PushMessage> take() {
        LocalDateTime now = LocalDateTime.now(clock);
        List<PushMessage> messages = new ArrayList<>();
        for (Notification n : notificationRepository.findByPushedAtIsNullAndCreatedAtLessThanEqual(now)) {
            // 예약 편지는 늘 0시에 도착해서, 방해 금지에 걸리면 버리지 않고 끝난 뒤에 보낸다
            boolean scheduledLetter = n.getType() == NotificationType.LETTER
                    && n.getCreatedAt().toLocalTime().equals(LocalTime.MIDNIGHT);
            NotificationSetting setting = settingRepository.findById(n.getUser().getId()).orElse(null);
            boolean quiet = setting != null && setting.isQuiet(now.toLocalTime());
            if (quiet && scheduledLetter) {
                continue;
            }
            n.pushed(now);
            LocalDateTime oldest = scheduledLetter ? now.minusDays(1) : now.minusHours(STALE_HOURS);
            if (n.getReadAt() == null && n.getCreatedAt().isAfter(oldest) && !quiet && wants(n, setting)) {
                Map<String, Object> data = new HashMap<>();
                data.put("id", n.getId());
                data.put("type", n.getType().name());
                data.put("targetId", n.getTargetId());
                pushTokenRepository.findByUserId(n.getUser().getId()).forEach(
                        token -> messages.add(new PushMessage(token.getToken(), "DooL", n.getMessage(), data)));
            }
        }
        return messages;
    }

    @Transactional
    public void forget(List<String> tokens) {
        pushTokenRepository.deleteAllById(tokens);
    }

    private boolean wants(Notification n, NotificationSetting setting) {
        if (setting != null && !setting.isPushOn()) {
            return false;
        }
        return typeSettingRepository.findByUserId(n.getUser().getId()).stream()
                .noneMatch(t -> t.getType() == n.getType() && !t.isPushOn());
    }
}
