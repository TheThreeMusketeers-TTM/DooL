package com.dool.domain.mypage.dto;

import com.dool.domain.pet.entity.PetSpecies;
import java.time.LocalDate;
import java.util.List;

/**
 * 1년 서재 — 펫 5단계 성장 앨범 응답 (DL-84).
 * 알(Lv.1) → 아기(Lv.2) → 어린이(Lv.3) → 청소년(Lv.4) → 성체(Lv.5) 단계별 도달 날짜를 제공한다.
 */
public record PetAlbumResponse(
        PetSpecies petKind,
        String petName,
        int currentLevel,
        LocalDate firstMetDate,
        List<StageEntry> stages) {

    public record StageEntry(
            int level,
            String label,
            LocalDate reachedDate,
            String accessory,
            String note) {
    }
}
