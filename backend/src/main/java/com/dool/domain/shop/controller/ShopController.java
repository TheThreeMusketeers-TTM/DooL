package com.dool.domain.shop.controller;

import com.dool.domain.shop.dto.CoinProductResponse;
import com.dool.domain.shop.dto.ShopItemResponse;
import com.dool.domain.shop.entity.ItemCategory;
import com.dool.domain.shop.service.ShopService;
import com.dool.domain.shop.service.ShopSort;
import com.dool.global.auth.LoginUserId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/shop")
@RequiredArgsConstructor
public class ShopController {

    private final ShopService shopService;

    @GetMapping("/items")
    public List<ShopItemResponse> getItems(
            @LoginUserId Long userId,
            @RequestParam(required = false) ItemCategory category,
            @RequestParam(required = false) ShopSort sort) {
        return shopService.getItems(userId, category, sort);
    }

    @GetMapping("/coin-products")
    public List<CoinProductResponse> getCoinProducts() {
        return shopService.getCoinProducts();
    }
}
