package com.dool.domain.mypage.controller;

import com.dool.domain.mypage.dto.PetAlbumResponse;
import com.dool.domain.mypage.service.MypagePetAlbumService;
import com.dool.global.auth.LoginUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 1년 서재 — 펫 5단계 성장 앨범 API (DL-84).
 */
@RestController
@RequestMapping("/api/mypage/pet-album")
@RequiredArgsConstructor
public class MypagePetAlbumController {

    private final MypagePetAlbumService mypagePetAlbumService;

    /** 펫 5단계(알~성체) 성장 앨범 및 단계별 도달 날짜 조회 */
    @GetMapping
    public PetAlbumResponse getPetAlbum(@LoginUserId Long userId) {
        return mypagePetAlbumService.getPetAlbum(userId);
    }
}
