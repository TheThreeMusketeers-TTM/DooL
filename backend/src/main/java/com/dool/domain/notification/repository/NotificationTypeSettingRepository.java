package com.dool.domain.notification.repository;

import com.dool.domain.notification.entity.NotificationTypeSetting;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationTypeSettingRepository
        extends JpaRepository<NotificationTypeSetting, NotificationTypeSetting.Key> {

    List<NotificationTypeSetting> findByUserId(Long userId);
}
