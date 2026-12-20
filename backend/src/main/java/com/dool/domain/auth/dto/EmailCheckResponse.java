package com.dool.domain.auth.dto;

/** true면 "사용할 수 있어요" */
public record EmailCheckResponse(boolean available) {
}
