package com.dool.domain.shop.dto;

import com.dool.domain.shop.entity.Item;

/**
 * 상점 목록의 아이템 하나. owned는 우리 커플이 가졌는지(간식은 늘 false), isNew는 판매 시작 후 14일 안인지,
 * soldCount는 산 커플 수 (많이 샀어요 정렬에 쓴다), count는 일회용 상품의 남은 수
 */
public record ShopItemResponse(
        String code, String category, String subCategory, String name, int price, int snacks,
        String spriteKey, boolean owned, boolean isNew, long soldCount, int count) {

    public static ShopItemResponse of(Item item, boolean owned, boolean isNew, long soldCount, int count) {
        return new ShopItemResponse(
                item.getCode(), item.getCategory().name(),
                item.getSubCategory() == null ? null : item.getSubCategory().name(),
                item.getName(), item.getPrice(), item.getSnacks(), item.getSpriteKey(), owned, isNew, soldCount, count);
    }
}
