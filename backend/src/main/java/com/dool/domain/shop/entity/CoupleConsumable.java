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
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 쓰면 없어지는 아이템(일회용 편지지)의 남은 수. 두 사람이 같이 쓴다 */
@Entity
@Table(
        name = "couple_consumables",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_couple_consumables_couple_item",
                columnNames = {"couple_id", "item_id"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CoupleConsumable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "couple_id", nullable = false)
    private Couple couple;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_id", nullable = false)
    private Item item;

    @Column(nullable = false)
    private int quantity;

    private CoupleConsumable(Couple couple, Item item, int quantity) {
        this.couple = couple;
        this.item = item;
        this.quantity = quantity;
    }

    public static CoupleConsumable of(Couple couple, Item item, int quantity) {
        return new CoupleConsumable(couple, item, quantity);
    }
}
