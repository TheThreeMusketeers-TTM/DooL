package com.dool.domain.shop.dto;

import java.util.List;

/** 한 번에 산 뒤 상태. total은 이번에 쓴 코인, snacks는 지금 커플이 가진 간식 수 */
public record CartPurchaseResponse(List<String> codes, int total, int coins, int snacks) {
}
