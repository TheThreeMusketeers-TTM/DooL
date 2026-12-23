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
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 공부 체크리스트 한 줄 */
@Entity
@Table(name = "study_todos", indexes = @Index(name = "idx_study_todos_user_date", columnList = "user_id, todo_date"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudyTodo {

    public static final int CONTENT_MAX = 50;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "todo_date", nullable = false)
    private LocalDate todoDate;

    @Column(nullable = false, length = CONTENT_MAX)
    private String content;

    @Column(name = "is_done", nullable = false)
    private boolean done;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private StudyTodo(User user, String content, LocalDateTime now) {
        this.user = user;
        this.content = content;
        this.todoDate = now.toLocalDate();
        this.createdAt = now;
    }

    public static StudyTodo of(User user, String content, LocalDateTime now) {
        return new StudyTodo(user, content, now);
    }

    public void check(boolean done) {
        this.done = done;
    }
}
