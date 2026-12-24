package com.dool.domain.letter.entity;

import com.dool.domain.shop.entity.Item;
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

/** 편지. deliverAt이 지나기 전에는 받는 사람에게 내용을 보여주지 않는다 */
@Entity
@Table(name = "letters", indexes = @Index(columnList = "receiver_id, deliver_at"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Letter {

    public static final int TITLE_MAX = 30;
    public static final int CONTENT_MAX = 1000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "receiver_id", nullable = false)
    private User receiver;

    @Column(nullable = false, length = TITLE_MAX)
    private String title;

    @Column(nullable = false, length = CONTENT_MAX)
    private String content;

    /** 비어 있으면 기본 편지지 */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paper_id")
    private Item paper;

    @Column(name = "deliver_at", nullable = false)
    private LocalDateTime deliverAt;

    private LocalDateTime readAt;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private Letter(User sender, User receiver, String title, String content, Item paper, LocalDateTime deliverAt, LocalDateTime now) {
        this.sender = sender;
        this.receiver = receiver;
        this.title = title;
        this.content = content;
        this.paper = paper;
        this.deliverAt = deliverAt;
        this.createdAt = now;
    }

    public static Letter of(User sender, User receiver, String title, String content, Item paper, LocalDateTime deliverAt,
            LocalDateTime now) {
        return new Letter(sender, receiver, title, content, paper, deliverAt, now);
    }

    public void read(LocalDateTime now) {
        if (readAt == null) {
            readAt = now;
        }
    }
}
