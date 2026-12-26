package com.dool.domain.mypage.controller;

import com.dool.domain.mypage.dto.QnaBookSummaryResponse;
import com.dool.domain.mypage.service.MypageQnaBookService;
import com.dool.global.auth.LoginUserId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 1년 서재 — 1일 1문답 책장 · 책 열람 · 표지 꾸미기 API (DL-84).
 */
@RestController
@RequestMapping("/api/mypage/qna-books")
@RequiredArgsConstructor
public class MypageQnaBookController {

    private final MypageQnaBookService mypageQnaBookService;

    /** 연도별 1일 1문답 책장 목록 조회 */
    @GetMapping
    public List<QnaBookSummaryResponse> getBooks(@LoginUserId Long userId) {
        return mypageQnaBookService.getBooks(userId);
    }
}
