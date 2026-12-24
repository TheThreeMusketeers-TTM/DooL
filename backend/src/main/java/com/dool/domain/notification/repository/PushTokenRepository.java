package com.dool.domain.notification.repository;

import com.dool.domain.notification.entity.PushToken;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PushTokenRepository extends JpaRepository<PushToken, String> {

    List<PushToken> findByUserId(Long userId);
}
