package com.dool.domain.shop.dto;

/** 구매 뒤 상태. snacks는 지금 커플이 가진 간식 수 */
public record PurchaseResponse(String code, int coins, int snacks) {
}
