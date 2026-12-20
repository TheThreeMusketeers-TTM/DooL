package com.dool.domain.couple.entity;

import com.dool.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 커플 초대 코드. 6자리, 만든 뒤 24시간 동안 한 번만 쓸 수 있다 */
@Entity
@Table(name = "invite_codes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class InviteCode {

    public static final int LENGTH = 6;
    public static final Duration VALID_FOR = Duration.ofHours(24);

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = LENGTH)
    private String code;

    /** 코드를 만든 사람 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    /** 연결에 쓰인 시각. 안 썼으면 비어 있다 */
    private LocalDateTime usedAt;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private InviteCode(String code, User user, LocalDateTime now) {
        this.code = code;
        this.user = user;
        this.createdAt = now;
        this.expiresAt = now.plus(VALID_FOR);
    }

    public static InviteCode issue(String code, User user, LocalDateTime now) {
        return new InviteCode(code, user, now);
    }

    public boolean isUsed() {
        return usedAt != null;
    }

    public boolean isExpired(LocalDateTime now) {
        return !now.isBefore(expiresAt);
    }

    public boolean isOwnedBy(Long userId) {
        return user.getId().equals(userId);
    }

    public void markUsed(LocalDateTime now) {
        this.usedAt = now;
    }

    /** 남은 시간(초). 지났으면 0 */
    public long remainingSeconds(LocalDateTime now) {
        return Math.max(0, Duration.between(now, expiresAt).getSeconds());
    }
}
