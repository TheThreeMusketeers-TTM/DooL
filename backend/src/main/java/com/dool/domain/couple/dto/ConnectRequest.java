package com.dool.domain.couple.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 상대에게 받은 6자리 코드. 소문자로 넣어도 된다 */
public record ConnectRequest(
        @NotBlank @Size(min = 6, max = 6) String code) {
}
