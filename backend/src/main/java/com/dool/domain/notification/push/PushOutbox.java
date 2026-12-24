package com.dool.domain.notification.push;

import com.dool.domain.notification.entity.Notification;
import com.dool.domain.notification.entity.NotificationSetting;
import com.dool.domain.notification.repository.NotificationRepository;
import com.dool.domain.notification.repository.NotificationSettingRepository;
import com.dool.domain.notification.repository.NotificationTypeSettingRepository;
import com.dool.domain.notification.repository.PushTokenRepository;
import java.time.Clock;
import java.time.LocalDateTime;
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
            n.pushed(now);
            if (n.getReadAt() == null && n.getCreatedAt().isAfter(now.minusHours(STALE_HOURS)) && wants(n, now)) {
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

    private boolean wants(Notification n, LocalDateTime now) {
        Long userId = n.getUser().getId();
        NotificationSetting setting = settingRepository.findById(userId).orElse(null);
        if (setting != null && (!setting.isPushOn() || setting.isQuiet(now.toLocalTime()))) {
            return false;
        }
        return typeSettingRepository.findByUserId(userId).stream()
                .noneMatch(t -> t.getType() == n.getType() && !t.isPushOn());
    }
}
