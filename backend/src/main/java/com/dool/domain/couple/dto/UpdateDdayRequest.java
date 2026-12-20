package com.dool.domain.couple.dto;

import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * 디데이 수정 요청. 바꿀 것만 보내고, 보내지 않은 값은 그대로 둔다. 둘 다 없으면 400.
 *
 * <ul>
 *   <li>startDate: "2025-03-01" 형식, 오늘보다 뒤일 수 없다</li>
 *   <li>ddayTitle: 최대 20자. 빈 문자열("")이나 공백만 보내면 지워서 기본 이름으로 돌아간다</li>
 * </ul>
 */
public record UpdateDdayRequest(
        LocalDate startDate,
        @Size(max = 20) String ddayTitle) {

    public boolean isEmpty() {
        return startDate == null && ddayTitle == null;
    }
}
