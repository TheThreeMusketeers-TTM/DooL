package com.dool.domain.travel.dto;

import jakarta.validation.constraints.NotNull;

/** 포토 뷰 지역 대표 사진 변경 요청 (DL-67) */
public record RegionCoverRequest(
        @NotNull Long photoId) {
}
