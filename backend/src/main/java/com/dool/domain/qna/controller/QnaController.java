package com.dool.domain.qna.controller;

import com.dool.domain.qna.dto.TodayQuestionResponse;
import com.dool.domain.qna.service.TodayQuestionService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/qna")
@RequiredArgsConstructor
public class QnaController {

    private final TodayQuestionService todayQuestionService;

    /** 오늘의 질문과 두 사람의 답 상태. 그날 처음 열면 이때 질문이 배정된다 */
    @GetMapping("/today")
    public TodayQuestionResponse getToday(@LoginUserId Long userId) {
        return todayQuestionService.getToday(userId);
    }
}
