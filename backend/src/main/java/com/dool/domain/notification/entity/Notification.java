package com.dool.domain.notification.entity;

import com.dool.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** 알림 목록의 한 줄. createdAt이 아직 안 된 알림(예약 편지)은 목록에 보이지 않는다 */
@Entity
@Table(name = "notifications", indexes = @Index(columnList = "user_id, created_at"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // DB enum 타입으로 만들면 종류를 늘릴 때 컬럼을 고쳐야 해서 문자열로 둔다
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private NotificationType type;

    @Column(nullable = false, length = 100)
    private String message;

    private Long targetId;

    private LocalDateTime readAt;

    /** 푸시를 처리한 시각. 설정 때문에 안 보낸 것도 적는다 */
    private LocalDateTime pushedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private Notification(User user, NotificationType type, String message, Long targetId, LocalDateTime createdAt) {
        this.user = user;
        this.type = type;
        this.message = message;
        this.targetId = targetId;
        this.createdAt = createdAt;
    }

    public static Notification of(User user, NotificationType type, String message, Long targetId,
            LocalDateTime createdAt) {
        return new Notification(user, type, message, targetId, createdAt);
    }

    public void pushed(LocalDateTime now) {
        pushedAt = now;
    }

    public void read(LocalDateTime now) {
        if (readAt == null) {
            readAt = now;
        }
    }
}
