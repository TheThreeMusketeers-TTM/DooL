package com.dool.domain.notification.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** 종류별 푸시 설정. 줄이 없으면 그 종류는 받는다 */
@Entity
@Table(name = "notification_type_settings")
@IdClass(NotificationTypeSetting.Key.class)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NotificationTypeSetting {

    public record Key(Long userId, NotificationType type) implements Serializable {
    }

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Id
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 20)
    private NotificationType type;

    @Column(nullable = false)
    private boolean pushOn;

    public NotificationTypeSetting(Long userId, NotificationType type, boolean pushOn) {
        this.userId = userId;
        this.type = type;
        this.pushOn = pushOn;
    }
}
