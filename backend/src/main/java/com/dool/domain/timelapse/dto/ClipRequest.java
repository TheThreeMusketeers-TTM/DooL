package com.dool.domain.timelapse.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/**
 * 클립 올리기. videoUrl은 영상 업로드 API(POST /api/files/videos)가 준 주소, seconds는 실제 찍힌 길이(초).
 * seconds는 소수 첫째 자리로 반올림해서 저장하고, 0 초과 10.0 이하만 받는다.
 */
public record ClipRequest(
        @NotBlank @Size(max = 500) String videoUrl,
        @NotNull BigDecimal seconds) {
}
