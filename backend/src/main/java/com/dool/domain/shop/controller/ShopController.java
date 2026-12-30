package com.dool.domain.shop.controller;

import com.dool.domain.shop.dto.CartPurchaseRequest;
import com.dool.domain.shop.dto.CartPurchaseResponse;
import com.dool.domain.shop.dto.CoinProductResponse;
import com.dool.domain.shop.dto.PurchaseResponse;
import com.dool.domain.shop.dto.ShopItemResponse;
import com.dool.domain.shop.entity.ItemCategory;
import com.dool.domain.shop.service.PurchaseService;
import com.dool.domain.shop.service.ShopService;
import com.dool.domain.shop.service.ShopSort;
import com.dool.global.auth.LoginUserId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/shop")
@RequiredArgsConstructor
public class ShopController {

    private final ShopService shopService;
    private final PurchaseService purchaseService;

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

    @PostMapping("/purchase")
    public CartPurchaseResponse purchaseCart(@LoginUserId Long userId, @RequestBody CartPurchaseRequest request) {
        return purchaseService.purchase(userId, request.items());
    }

    @PostMapping("/items/{code}/purchase")
    public PurchaseResponse purchase(@LoginUserId Long userId, @PathVariable String code) {
        return purchaseService.purchase(userId, code);
    }
}
