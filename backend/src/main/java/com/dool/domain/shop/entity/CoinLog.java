package com.dool.domain.shop.entity;

import com.dool.domain.couple.entity.Couple;
import com.dool.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 코인이 늘고 준 기록. amount는 늘면 +, 줄면 -이고 balance는 그 뒤 남은 코인이다 */
@Entity
@Table(name = "coin_logs")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CoinLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    /** 누가 했는지 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CoinLogReason reason;

    @Column(nullable = false)
    private int amount;

    @Column(nullable = false)
    private int balance;

    /** 구매일 때 산 아이템 */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "item_id")
    private Item item;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private CoinLog(Couple couple, User user, CoinLogReason reason, int amount, int balance, Item item,
            LocalDateTime createdAt) {
        this.couple = couple;
        this.user = user;
        this.reason = reason;
        this.amount = amount;
        this.balance = balance;
        this.item = item;
        this.createdAt = createdAt;
    }

    public static CoinLog of(Couple couple, User user, CoinLogReason reason, int amount, int balance, Item item,
            LocalDateTime createdAt) {
        return new CoinLog(couple, user, reason, amount, balance, item, createdAt);
    }
}
