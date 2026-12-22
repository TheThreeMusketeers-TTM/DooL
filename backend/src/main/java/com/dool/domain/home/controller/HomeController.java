package com.dool.domain.home.controller;

import com.dool.domain.home.dto.HomeResponse;
import com.dool.domain.home.service.HomeService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/home")
@RequiredArgsConstructor
public class HomeController {

    private final HomeService homeService;

    @GetMapping
    public HomeResponse getHome(@LoginUserId Long userId) {
        return homeService.getHome(userId);
    }
}
