package com.dool.domain.reward.controller;

import com.dool.domain.reward.dto.StreakRewardResponse;
import com.dool.domain.reward.service.RewardService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/rewards")
@RequiredArgsConstructor
public class RewardController {

    private final RewardService rewardService;

    @GetMapping("/streak")
    public StreakRewardResponse streak(@LoginUserId Long userId) {
        return rewardService.streak(userId);
    }
}
