package com.dool.domain.qna.entity;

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

/**
 * 콕 찌르기. 1일 1문답(QNA)과 공부방(STUDY)이 이 테이블 하나를 같이 쓴다.
 * couple_question_id는 문답일 때만 있고 공부방이면 null이다.
 * 하루 3번 제한(DL-45)은 문답에만 있고, sender_id · type · created_at으로 센다
 */
@Entity
@Table(
        name = "pokes",
        indexes = @Index(name = "idx_pokes_sender_type_created_at", columnList = "sender_id, type, created_at"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Poke {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "receiver_id", nullable = false)
    private User receiver;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PokeType type;

    /** 문답일 때만 있다. 공부방이면 null */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "couple_question_id")
    private CoupleQuestion coupleQuestion;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private Poke(User sender, User receiver, PokeType type, CoupleQuestion coupleQuestion, LocalDateTime now) {
        this.sender = sender;
        this.receiver = receiver;
        this.type = type;
        this.coupleQuestion = coupleQuestion;
        this.createdAt = now;
    }

    /** 문답에서 보낸 콕 찌르기. 어느 질문에서 보냈는지 꼭 있어야 한다 */
    public static Poke ofQna(CoupleQuestion coupleQuestion, User sender, User receiver, LocalDateTime now) {
        if (coupleQuestion == null) {
            throw new IllegalArgumentException("문답 콕 찌르기에는 커플 질문이 있어야 한다");
        }
        return new Poke(sender, receiver, PokeType.QNA, coupleQuestion, now);
    }

    /** 공부방에서 보낸 콕 찌르기. 커플 질문은 없다 */
    public static Poke ofStudy(User sender, User receiver, LocalDateTime now) {
        return new Poke(sender, receiver, PokeType.STUDY, null, now);
    }
}
