package com.dool.domain.study.entity;

import com.dool.domain.couple.entity.Couple;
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
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 커플의 한 주 공부 내기. 그 주가 끝나면 진 사람을 정한다 */
@Entity
@Table(name = "study_bets", uniqueConstraints = @UniqueConstraint(columnNames = {"couple_id", "week_start"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudyBet {

    public static final int CONTENT_MAX = 50;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    @Column(name = "week_start", nullable = false)
    private LocalDate weekStart;

    @Column(nullable = false, length = CONTENT_MAX)
    private String content;

    /** 비겼으면 정해진 뒤에도 비어 있다 */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "loser_id")
    private User loser;

    private LocalDateTime settledAt;

    private StudyBet(Couple couple, LocalDate weekStart, String content) {
        this.couple = couple;
        this.weekStart = weekStart;
        this.content = content;
    }

    public static StudyBet of(Couple couple, LocalDate weekStart, String content) {
        return new StudyBet(couple, weekStart, content);
    }

    public void change(String content) {
        this.content = content;
    }

    public void settle(User loser, LocalDateTime now) {
        this.loser = loser;
        this.settledAt = now;
    }
}
