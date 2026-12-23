package com.dool.domain.study.dto;

import jakarta.validation.constraints.NotNull;

public record TodoCheckRequest(@NotNull Boolean done) {
}
