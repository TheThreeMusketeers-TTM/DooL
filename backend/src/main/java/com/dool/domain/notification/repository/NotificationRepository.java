package com.dool.domain.notification.repository;

import com.dool.domain.notification.entity.Notification;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByUserIdAndCreatedAtLessThanEqualOrderByCreatedAtDescIdDesc(Long userId, LocalDateTime now);

    Optional<Notification> findByIdAndUserIdAndCreatedAtLessThanEqual(Long id, Long userId, LocalDateTime now);

    int countByUserIdAndReadAtIsNullAndCreatedAtLessThanEqual(Long userId, LocalDateTime now);

    @Modifying
    @Query("update Notification n set n.readAt = :now "
            + "where n.user.id = :userId and n.readAt is null and n.createdAt <= :now")
    void readAll(@Param("userId") Long userId, @Param("now") LocalDateTime now);

    @Modifying
    @Query("delete from Notification n where n.createdAt < :before")
    void deleteOlderThan(@Param("before") LocalDateTime before);
}
