package com.dool.domain.shop.dto;

/** 코인 충전 상품. id는 스토어(App Store · Google Play)에 등록할 상품 ID와 같다 */
public record CoinProductResponse(String id, int coins, int bonus, String priceLabel, String badge) {
}
