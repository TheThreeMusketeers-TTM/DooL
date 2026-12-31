package com.dool.domain.shop.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 상점 아이템. resources/shop/items.csv에서 서버가 시작할 때 채운다 (ItemSeeder).
 * 가격이 0인 아이템은 기본 아이템이라 모든 커플이 처음부터 가진다
 */
@Entity
@Table(name = "items")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Item {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 앱과 주고받는 아이템 이름표 (예: hair-bob) */
    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ItemCategory category;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private ItemSubCategory subCategory;

    @Column(nullable = false, length = 30)
    private String name;

    @Column(nullable = false)
    private int price;

    /** 간식 상품이면 사면 늘어나는 간식 수, 아니면 0 */
    @Column(nullable = false)
    private int snacks;

    /** 앱 스프라이트 파일 이름 (예: hair/BOB). 몸마다 그림이 따로 있으면 ;로 이어 적는다 (여성;남성) */
    @Column(length = 100)
    private String spriteKey;

    /** 판매 시작일. 이날부터 14일 동안 '새로 나왔어요' */
    @Column(nullable = false)
    private LocalDate saleStartDate;

    @Column(nullable = false)
    private boolean onSale;

    private Item(String code, ItemCategory category, ItemSubCategory subCategory, String name, int price, int snacks,
            String spriteKey, LocalDate saleStartDate) {
        this.code = code;
        this.category = category;
        this.subCategory = subCategory;
        this.name = name;
        this.price = price;
        this.snacks = snacks;
        this.spriteKey = spriteKey;
        this.saleStartDate = saleStartDate;
        this.onSale = true;
    }

    public static Item of(String code, ItemCategory category, ItemSubCategory subCategory, String name, int price,
            int snacks, String spriteKey, LocalDate saleStartDate) {
        if (price < 0 || snacks < 0) {
            throw new IllegalArgumentException("가격과 간식 수는 0 이상이어야 한다: " + code);
        }
        if ((category == ItemCategory.SNACK) != (snacks > 0)) {
            throw new IllegalArgumentException("간식 탭 아이템만 간식 수를 가진다: " + code);
        }
        return new Item(code, category, subCategory, name, price, snacks, spriteKey, saleStartDate);
    }

    /** 일회용 편지지의 code는 영구 소장 편지지 code 뒤에 이것을 붙인다 */
    public static final String ONE_TIME_SUFFIX = "-once";

    public boolean isOneTime() {
        return category == ItemCategory.LETTER && code.endsWith(ONE_TIME_SUFFIX);
    }

    /** 여러 번, 여러 개 살 수 있는 상품 */
    public boolean isStackable() {
        return category == ItemCategory.SNACK || isOneTime();
    }

    /** 기본 아이템 (가격 0, 간식 제외). 모든 커플이 처음부터 가진다 */
    public boolean isBasic() {
        return price == 0 && category != ItemCategory.SNACK;
    }
}
