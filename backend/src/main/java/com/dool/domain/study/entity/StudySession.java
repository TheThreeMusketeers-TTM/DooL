package com.dool.domain.study.entity;

import com.dool.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

/** 타이머 한 번의 기록. endedAt이 비어 있으면 지금 공부 중 */
@Entity
@Table(name = "study_sessions", indexes = @Index(name = "idx_study_sessions_user", columnList = "user_id, ended_at"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudySession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, updatable = false)
    private LocalDateTime startedAt;

    private LocalDateTime endedAt;

    private StudySession(User user, LocalDateTime now) {
        this.user = user;
        this.startedAt = now;
    }

    public static StudySession start(User user, LocalDateTime now) {
        return new StudySession(user, now);
    }

    public void stop(LocalDateTime now) {
        this.endedAt = now;
    }
}
