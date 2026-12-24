package com.dool.domain.notification.repository;

import com.dool.domain.notification.entity.Notification;
import com.dool.domain.notification.entity.NotificationType;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /** (beforeAt, beforeId)보다 뒤에 오는 것부터. 번호가 아니라 위치로 이어 받아서 지우거나 읽어도 빠지는 것이 없다 */
    @Query("select n from Notification n where n.user.id = :userId and n.createdAt <= :now "
            + "and n.type in :types "
            + "and ((:unread = true and n.readAt is null) or (:read = true and n.readAt is not null)) "
            + "and (n.createdAt < :beforeAt or (n.createdAt = :beforeAt and n.id < :beforeId)) "
            + "order by n.createdAt desc, n.id desc")
    List<Notification> findPage(@Param("userId") Long userId, @Param("now") LocalDateTime now,
            @Param("types") Collection<NotificationType> types,
            @Param("unread") boolean unread, @Param("read") boolean read,
            @Param("beforeAt") LocalDateTime beforeAt, @Param("beforeId") Long beforeId, Limit limit);

    Optional<Notification> findByIdAndUserIdAndCreatedAtLessThanEqual(Long id, Long userId, LocalDateTime now);

    List<Notification> findByPushedAtIsNullAndCreatedAtLessThanEqual(LocalDateTime now);

    int countByUserIdAndReadAtIsNullAndCreatedAtLessThanEqual(Long userId, LocalDateTime now);

    @Modifying
    @Query("update Notification n set n.readAt = :now "
            + "where n.user.id = :userId and n.readAt is null and n.createdAt <= :now")
    void readAll(@Param("userId") Long userId, @Param("now") LocalDateTime now);

    @Modifying
    @Query("delete from Notification n where n.user.id = :userId and n.id in :ids")
    void deleteMine(@Param("userId") Long userId, @Param("ids") List<Long> ids);

    @Modifying
    @Query("delete from Notification n where n.createdAt < :before")
    void deleteOlderThan(@Param("before") LocalDateTime before);
}
