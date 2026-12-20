package com.dool.global.error;

/** 오류 응답 본문. 예: {"code": "EXPIRED_TOKEN", "message": "로그인이 만료됐어요. 다시 로그인해 주세요"} */
public record ErrorResponse(String code, String message) {

    public static ErrorResponse of(ErrorCode errorCode) {
        return new ErrorResponse(errorCode.name(), errorCode.getMessage());
    }
}
