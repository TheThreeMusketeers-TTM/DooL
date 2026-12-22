package com.dool.domain.shop.entity;

import com.dool.domain.couple.entity.Couple;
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
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 커플이 산 아이템. 두 사람이 같이 쓴다. 기본 아이템과 간식은 여기에 남기지 않는다 */
@Entity
@Table(
        name = "couple_items",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_couple_items_couple_item",
                columnNames = {"couple_id", "item_id"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CoupleItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_id", nullable = false)
    private Item item;

    @Column(nullable = false, updatable = false)
    private LocalDateTime purchasedAt;

    private CoupleItem(Couple couple, Item item, LocalDateTime purchasedAt) {
        this.couple = couple;
        this.item = item;
        this.purchasedAt = purchasedAt;
    }

    public static CoupleItem of(Couple couple, Item item, LocalDateTime purchasedAt) {
        return new CoupleItem(couple, item, purchasedAt);
    }
}
