package com.dool.domain.shop.dto;

import java.util.List;

/** 한 번에 살 상품들. quantity는 간식처럼 여러 번 살 수 있는 상품만 2 이상이고, 빼면 1 */
public record CartPurchaseRequest(List<Line> items) {

    public record Line(String code, Integer quantity) {

        public int count() {
            return quantity == null ? 1 : quantity;
        }
    }
}
