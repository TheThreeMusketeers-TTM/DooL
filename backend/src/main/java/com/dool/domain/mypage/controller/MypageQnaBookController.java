package com.dool.domain.mypage.controller;

import com.dool.domain.mypage.dto.QnaBookDetailResponse;
import com.dool.domain.mypage.dto.QnaBookSummaryResponse;
import com.dool.domain.mypage.dto.UpdateQnaBookCoverRequest;
import com.dool.domain.mypage.service.MypageQnaBookService;
import com.dool.global.auth.LoginUserId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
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

    /** 특정 연도 1일 1문답 책 펼치기 (월별 필터 ?month=1..12 선택 가능) */
    @GetMapping("/{year}")
    public QnaBookDetailResponse getBookDetail(
            @LoginUserId Long userId,
            @PathVariable int year,
            @RequestParam(required = false) Integer month) {
        return mypageQnaBookService.getBookDetail(userId, year, month);
    }

    /** 특정 연도 1일 1문답 책 표지 꾸미기 저장 */
    @PutMapping("/{year}/cover")
    public QnaBookSummaryResponse saveCover(
            @LoginUserId Long userId,
            @PathVariable int year,
            @RequestBody UpdateQnaBookCoverRequest request) {
        return mypageQnaBookService.saveCover(userId, year, request);
    }
}
